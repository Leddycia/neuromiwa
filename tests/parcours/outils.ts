import { expect, type Page } from '@playwright/test';

export const visite = (page: Page): ReturnType<Page['locator']> => page.locator('.visite');
export async function ouvrir(page: Page, chemin: string): Promise<string[]> {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => { erreurs.push(e.message); });
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  await page.goto(chemin);
  return erreurs;
}
export const attendre3D = (page: Page): Promise<void> => expect(visite(page)).toHaveAttribute('data-phase', 'prete', { timeout: 40_000 });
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
