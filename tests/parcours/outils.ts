import { expect, test, type Page } from '@playwright/test';

export const visite = (page: Page): ReturnType<Page['locator']> => page.locator('.visite');
export async function ouvrir(page: Page, chemin: string): Promise<string[]> {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => { erreurs.push(e.message); });
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  await page.goto(chemin);
  return erreurs;
}
// Sur une machine sans carte graphique (SANS_3D), un essai de la 3D s'arrête là et compte comme « sauté ».
export const demander3D = (): void => { test.skip(Boolean(process.env.SANS_3D), 'la 3D est coupée sur cette machine'); };
export async function attendre3D(page: Page): Promise<void> {
  demander3D();
  await expect(visite(page)).toHaveAttribute('data-phase', 'prete', { timeout: 40_000 });
}
// Sur téléphone, une carte ne s'ouvre que par son icône d'information ; sur grand écran, elle est déjà là.
export async function ouvrirCarte(page: Page, id?: string, face: 'cerveau' | 'machine' = 'cerveau'): Promise<void> {
  await expect(visite(page)).toHaveAttribute('data-ecran', /etroit|large/);
  if (await visite(page).getAttribute('data-ecran') === 'large') return;
  const icone = page.locator(`.repere[data-face="${face}"]${id ? `[data-id="${id}"]` : ''}`).first();
  await expect(icone).toBeVisible();
  await expect(page.locator('.carte, .comparaison')).toHaveCount(0);
  // Elle prend sa place quand la 3D arrive, puis suit la caméra : on la touche une fois posée, comme un visiteur.
  await expect.poll(() => icone.evaluate(async (e) => {
    const avant = e.getBoundingClientRect();
    await new Promise((r) => { setTimeout(r, 150); });
    const apres = e.getBoundingClientRect();
    return document.querySelector('.visite')?.getAttribute('data-phase') !== 'attente' && Math.hypot(apres.x - avant.x, apres.y - avant.y) < 3;
  }), { timeout: 40_000 }).toBe(true);
  await icone.click({ force: true }); // le modèle tourne lentement : elle n'est jamais tout à fait immobile
}
// Après un choix, la page défile doucement. Un clic donné pendant ce temps par Playwright annule le défilement : on attend qu'il finisse, comme un visiteur.
export const finDuDefilement = (page: Page): Promise<void> => page.evaluate(() => new Promise<void>((fin) => {
  let [y, calmes] = [scrollY, 0];
  const voir = (): void => {
    calmes = scrollY === y ? calmes + 1 : 0;
    y = scrollY;
    if (calmes >= 10) fin(); else requestAnimationFrame(voir);
  };
  requestAnimationFrame(voir);
}));
// Les autres pages, la langue et l'affichage sont dans le menu.
export async function ouvrirDuMenu(page: Page, nom: string): Promise<void> {
  await page.locator('.versMenu').click();
  await page.getByRole('dialog').getByRole('link', { name: nom, exact: true }).click();
}
// La langue se change dans le menu.
export async function changerLangue(page: Page, nom: string): Promise<void> {
  await page.locator('.versMenu').click();
  await page.locator('.menu summary').click();
  await page.getByRole('link', { name: nom, exact: true }).click();
}
// D'une vue à l'autre, par les boutons « Cerveau, Cortex, Neurone… », présents partout.
export const lienEchelle = (page: Page, scene: string): ReturnType<Page['locator']> => page.locator(`.echelles a[href$="/${scene}/"]`);
export const versEchelle = (page: Page, scene: string): Promise<void> => lienEchelle(page, scene).click();
// De vrais doigts, du premier point au second.
export async function glisserDoigts(page: Page, doigts: readonly { readonly de: readonly [number, number]; readonly a: readonly [number, number] }[]): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const points = (part: number): { x: number; y: number; id: number }[] => doigts.map(({ de, a }, id) => ({ x: de[0] + (a[0] - de[0]) * part, y: de[1] + (a[1] - de[1]) * part, id }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(0) });
  for (let i = 1; i <= 10; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(i / 10) }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}
// Un geste vers l'avant (1) ou vers l'arrière (-1) : la molette sur ordinateur, deux doigts sur téléphone.
export async function avancer(page: Page, sens: 1 | -1, tactile: boolean): Promise<void> {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const [x, y] = [width / 2, height * 0.45];
  if (tactile) {
    const [avant, apres] = sens > 0 ? [30, 100] : [100, 30];
    await glisserDoigts(page, [{ de: [x - avant, y], a: [x - apres, y] }, { de: [x + avant, y], a: [x + apres, y] }]);
    return;
  }
  await page.mouse.move(x, y);
  for (let i = 0; i < 4; i += 1) { await page.mouse.wheel(0, -120 * sens); await page.waitForTimeout(40); }
}
