// Le repère « Vous êtes ici » : absent quand le cerveau entier se voit déjà, présent dès qu'on y entre et dans les quatre autres vues.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { attendre3D, ouvrir, versEchelle } from './outils';

const ici = (page: Page): Locator => page.locator('.ici');
const nom = (page: Page): Locator => page.locator('.ici strong');
interface Boite { readonly x: number; readonly y: number; readonly width: number; readonly height: number }
const boite = async (cible: Locator): Promise<Boite> => { const b = await cible.boundingBox(); if (!b) throw new Error('Élément absent de l’écran'); return b; };
const centre = ({ x, y, width, height }: Boite): readonly [number, number] => [x + width / 2, y + height / 2];
const point = (page: Page): Locator => page.locator('.ici g circle').last();
// Le point est au milieu de la zone allumée, pas seulement quelque part sur le dessin.
const auMilieu = (page: Page): Promise<void> => expect.poll(async () => {
  const [[px, py], zone] = [centre(await boite(point(page))), await boite(page.locator('.ici path'))];
  return Math.max(Math.abs(px - zone.x - zone.width / 2) / zone.width, Math.abs(py - zone.y - zone.height / 2) / zone.height);
}).toBeLessThan(0.15);

test('du cerveau au cortex, le point quitte le visiteur et rejoint le lobe temporal', async ({ page }) => {
  await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  await page.getByRole('button', { name: 'Entrer dans le cerveau' }).click();
  await expect(ici(page)).toBeVisible({ timeout: 20_000 });
  await versEchelle(page, 'cortex');
  await expect(nom(page)).toHaveText('Lobe temporal');
  await auMilieu(page);
});

test('en entrant dans le cerveau, un point montre où l’on est ; en sortant, il disparaît', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  await expect(ici(page), 'le cerveau entier est déjà devant le visiteur').toHaveCount(0);
  await page.getByRole('button', { name: 'Entrer dans le cerveau' }).click();
  await expect(page.getByRole('status')).toHaveText('Sous le cortex, à l’intérieur du cerveau', { timeout: 20_000 });
  await expect(ici(page)).toContainText('Vous êtes ici');
  await expect(nom(page)).toHaveText(/^Lobe (frontal|pariétal|temporal|occipital) (gauche|droit)$/);
  const [px, py] = centre(await boite(point(page)));
  const dessin = await boite(page.locator('.ici svg'));
  expect(px).toBeGreaterThan(dessin.x);
  expect(px).toBeLessThan(dessin.x + dessin.width);
  expect(py).toBeGreaterThan(dessin.y);
  expect(py).toBeLessThan(dessin.y + dessin.height);
  await page.getByRole('button', { name: 'Sortir du cerveau' }).click();
  await expect(ici(page)).toHaveCount(0, { timeout: 20_000 });
  expect(erreurs).toEqual([]);
});

test('le point et le nom suivent le visiteur quand il se tourne', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // le modèle ne tourne pas seul
  await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  await page.getByRole('button', { name: 'Entrer dans le cerveau' }).click();
  await expect(ici(page)).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(400);
  const [depart, nomDepart] = [centre(await boite(point(page))), await nom(page).innerText()];
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  for (let tour = 0; tour < 3; tour += 1) { // un demi-tour environ
    await page.mouse.move(width * 0.25, height * 0.55);
    await page.mouse.down();
    await page.mouse.move(width * 0.75, height * 0.55, { steps: 8 });
    await page.mouse.up();
  }
  await expect.poll(async () => { const [x, y] = centre(await boite(point(page))); return Math.hypot(x - depart[0], y - depart[1]); }).toBeGreaterThan(3);
  await expect(nom(page)).not.toHaveText(nomDepart);
});

test('dans les autres vues, l’endroit d’où vient le tissu s’allume, sans inventer de point précis', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/cortex/');
  await attendre3D(page);
  await expect(nom(page)).toHaveText('Lobe temporal');
  await expect(point(page)).toBeVisible();
  await auMilieu(page);
  for (const [scene, texte, visible] of [['neurone', 'Cortex', false], ['synapse', 'Lobe temporal', true], ['canaux', 'Membrane d’un neurone', false]] as const) {
    await versEchelle(page, scene);
    await expect(nom(page)).toHaveText(texte);
    await expect(point(page)).toBeVisible({ visible });
    if (visible) await auMilieu(page);
  }
  expect(erreurs).toEqual([]);
});

test('le repère laisse sa place à la comparaison, ne cache rien et laisse passer le doigt', async ({ page }) => {
  await ouvrir(page, '/fr/cortex/');
  await attendre3D(page);
  await expect(page.locator('.ici image')).toHaveAttribute('href', /situation-v1\/cerveau\.webp$/);
  expect((await page.request.get('/3d/situation-v1/cerveau.webp')).status()).toBe(200);
  const repere = await boite(ici(page));
  for (const choix of ['.echelles', '.versMenu', '.rang', '.entete [role="status"]']) {
    const autre = await boite(page.locator(choix));
    const separes = repere.x + repere.width <= autre.x || autre.x + autre.width <= repere.x || repere.y + repere.height <= autre.y || autre.y + autre.height <= repere.y;
    expect(separes, choix).toBe(true);
  }
  const [x, y] = centre(await boite(page.locator('.ici svg')));
  expect(await page.evaluate(([a, b]) => document.elementFromPoint(a ?? 0, b ?? 0)?.closest('.toile') !== null, [x, y])).toBe(true);
  await page.getByRole('button', { name: 'Comparer à l’IA' }).click();
  await expect(ici(page)).toHaveCount(0);
});

test('sans 3D, le repère dit quand même d’où vient le tissu', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', JSON.stringify({ image: 'texte', entreeVue: true })); });
  await ouvrir(page, '/fr/synapse/');
  await expect(page.locator('.visite')).toHaveAttribute('data-phase', 'texte');
  await expect(nom(page)).toHaveText('Lobe temporal');
});
