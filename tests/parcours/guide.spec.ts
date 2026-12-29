import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { NAVIGATION } from '../../apps/web/src/textes/navigation';
import { attendre3D, ouvrir, ouvrirDuMenu, versEchelle, visite } from './outils';

const { guide } = NAVIGATION.fr;
const boite = (page: Page): ReturnType<Page['locator']> => page.locator('.guide');
const suivant = (page: Page): Promise<void> => boite(page).getByRole('button', { name: guide.suivant }).click();
const fait = (page: Page): Promise<void> => expect(boite(page).locator('.guide-fait')).toHaveText(guide.fait);
const nouveauVenu = async (page: Page): Promise<void> => { await page.addInitScript(() => { if (!sessionStorage.getItem('pret')) { sessionStorage.setItem('pret', 'oui'); localStorage.setItem('neuromiwa.preferences', '{"entreeVue":true,"guideVu":false}'); } }); };

// De vrais gestes : la souris sur ordinateur, les doigts sur téléphone.
async function glisser(page: Page, doigts: readonly (readonly [number, number, number])[]): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const points = (part: number): { x: number; y: number; id: number }[] => doigts.map(([x, y, dx], id) => ({ x: x + dx * part, y, id }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(0) });
  for (let i = 1; i <= 10; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(i / 10) }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('le guide accompagne un nouveau venu du premier geste à la dernière vue, puis ne revient plus', async ({ page }, info) => {
  const tactile = info.project.name === 'telephone';
  await nouveauVenu(page);
  const erreurs = await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  await expect(boite(page), 'rien ne s’ouvre d’office').toHaveCount(0);
  await page.getByRole('button', { name: guide.invitation }).click();
  await expect(boite(page)).toBeFocused();
  await expect(boite(page)).toContainText('Étape 1 sur 5');
  if (tactile) await glisser(page, [[120, 330, 150]]);
  else { await page.mouse.move(640, 250); await page.mouse.down(); await page.mouse.move(800, 250, { steps: 8 }); await page.mouse.up(); }
  await fait(page);
  await suivant(page);
  await expect(boite(page).locator('.guide-fait')).toBeEmpty();
  if (tactile) await glisser(page, [[180, 330, -70], [210, 330, 70]]);
  else { await page.mouse.move(640, 250); await page.mouse.wheel(0, -120); }
  await fait(page);
  await suivant(page);
  await page.locator('.versStructures').click();
  await page.locator('#liste').getByRole('link', { name: 'Thalamus gauche' }).click();
  await fait(page);
  await suivant(page);
  await page.locator('.versMachine').click();
  await fait(page);
  await suivant(page);
  await versEchelle(page, 'neurone');
  await fait(page);
  await suivant(page);
  await boite(page).getByRole('button', { name: guide.terminer }).click();
  await expect(boite(page)).toHaveCount(0);
  await expect(page.locator('.commandes'), 'le clavier garde sa place').toBeFocused();
  await page.reload();
  await attendre3D(page);
  await expect(page.locator('.invitation')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

for (const bas of [false, true]) test(`le guide ne couvre aucun bouton, reste lisible, et Échap le referme (${bas ? 'écran bas' : 'écran habituel'})`, async ({ page }) => {
  if (bas) await page.setViewportSize({ width: 780, height: 360 });
  await ouvrir(page, '/fr/cerveau/#guide');
  await attendre3D(page);
  await expect(boite(page)).toBeVisible();
  await expect(page).toHaveURL(/\/fr\/cerveau\/$/); // l'ancre ne rouvre pas le guide au rechargement
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  const croise = await page.evaluate(() => {
    const g = document.querySelector('.guide')?.getBoundingClientRect();
    if (!g) throw new Error('Guide absent');
    return [...document.querySelectorAll('.rang > *, .outils > *, .echelles, .fil')].filter((e) => { const b = e.getBoundingClientRect(); return b.height > 0 && b.left < g.right && g.left < b.right && b.top < g.bottom && g.top < b.bottom; }).length;
  });
  expect(croise).toBe(0);
  await page.keyboard.press('Escape');
  await expect(boite(page)).toHaveCount(0);
});

test('on peut refuser la proposition, et retrouver le guide dans l’aide', async ({ page }) => {
  await nouveauVenu(page);
  await ouvrir(page, '/fr/synapse/');
  await attendre3D(page);
  await page.getByRole('button', { name: guide.masquer }).click();
  await page.reload();
  await attendre3D(page);
  await expect(page.locator('.invitation')).toHaveCount(0);
  await ouvrirDuMenu(page, 'Aide');
  await page.getByRole('dialog').getByRole('button', { name: guide.suivre }).click();
  await expect(boite(page)).toBeFocused();
  await boite(page).getByRole('button', { name: guide.quitter }).click();
  await expect(boite(page)).toHaveCount(0);
  await page.goto('/fr/aide/');
  await page.getByRole('link', { name: guide.suivre }).click();
  await expect(boite(page)).toBeVisible({ timeout: 40_000 });
});

test('la proposition s’efface dès que le visiteur explore seul', async ({ page }) => {
  await nouveauVenu(page);
  await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  await expect(page.locator('.invitation')).toBeVisible();
  await versEchelle(page, 'neurone');
  await expect(page.locator('.invitation')).toHaveCount(0);
  await page.reload();
  await attendre3D(page);
  await expect(page.locator('.invitation'), 'et elle ne revient pas').toHaveCount(0);
});

test('accepté pendant une comparaison, le guide la ferme : chaque bouton dont il parle est à l’écran', async ({ page }) => {
  await nouveauVenu(page);
  await ouvrir(page, '/fr/cerveau/#miroir');
  await attendre3D(page);
  await page.getByRole('button', { name: guide.invitation }).click();
  await expect(visite(page)).toHaveAttribute('data-miroir', 'false');
  await expect(visite(page)).toHaveAttribute('data-guide', 'tourner');
  await suivant(page);
  await suivant(page);
  await expect(visite(page)).toHaveAttribute('data-guide', 'partie');
  await expect(page.locator('.versStructures')).toBeVisible();
});

test('sans 3D, le guide ne demande que ce qui est possible', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', '{"image":"texte","entreeVue":true}'); });
  await ouvrir(page, '/fr/neurone/#guide');
  await expect(visite(page)).toHaveAttribute('data-guide', 'partie');
  await expect(boite(page)).toContainText('Étape 1 sur 3');
});

test('la 3D coupée pendant le guide : il reprend à une étape possible', async ({ page }) => {
  await ouvrir(page, '/fr/cerveau/#guide');
  await attendre3D(page);
  await expect(visite(page)).toHaveAttribute('data-guide', 'tourner');
  await page.locator('.versMenu').click();
  await page.getByRole('radio', { name: 'Sans 3D' }).check();
  await page.keyboard.press('Escape');
  await expect(visite(page)).toHaveAttribute('data-guide', 'partie');
  await expect(boite(page)).toContainText('Étape 1 sur 3');
});

test('relancer le guide depuis l’aide le reprend au début, et y ramène le clavier', async ({ page }) => {
  await ouvrir(page, '/fr/cerveau/#guide');
  await attendre3D(page);
  await suivant(page);
  await expect(boite(page)).toContainText('Étape 2 sur 5');
  await ouvrirDuMenu(page, 'Aide');
  await page.getByRole('dialog').getByRole('button', { name: guide.suivre }).click();
  await expect(boite(page)).toContainText('Étape 1 sur 5');
  await expect(boite(page)).toBeFocused();
});
