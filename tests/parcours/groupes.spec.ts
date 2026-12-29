// Le graphique « femmes et hommes » : deux groupes qui se recouvrent, un volume à choisir, deux études jamais mélangées.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { attendre3D, ouvrir, ouvrirCarte } from './outils';

const CHEMIN = '/fr/cerveau/femmes-et-hommes/';

test('le curseur change la phrase, au doigt comme au clavier', async ({ page }) => {
  const erreurs = await ouvrir(page, CHEMIN);
  await attendre3D(page);
  await ouvrirCarte(page, 'femmes-et-hommes');
  const graphique = page.getByRole('figure', { name: /Volume du cerveau/ });
  const curseur = graphique.getByRole('slider', { name: 'Choisir un volume' });
  await expect(graphique).toContainText(/1\s200\scm³ est plus volumineux que 78\s% des cerveaux de femmes et 23\s% des cerveaux d’hommes/);
  await curseur.focus();
  await page.keyboard.press('ArrowRight');
  await expect(curseur).toHaveValue('1210');
  await expect(curseur).toHaveAttribute('aria-valuetext', /1\s210\scm³/); // un lecteur d'écran entend la phrase entière
  await page.keyboard.press('Home');
  await expect(graphique).toContainText(/700\scm³ est plus volumineux que 0\s% .* et 0\s%/);
  await curseur.scrollIntoViewIfNeeded();
  const boite = await curseur.boundingBox();
  if (!boite) throw new Error('curseur absent');
  expect(boite.height).toBeGreaterThanOrEqual(44);
  await curseur.click({ position: { x: boite.width / 2, y: boite.height / 2 } });
  await expect.poll(async () => Math.abs(Number(await curseur.inputValue()) - 1150)).toBeLessThanOrEqual(10); // le milieu de l'axe
  // Le trait blanc tombe au centre de la poignée, d'un bout à l'autre de l'axe.
  for (const v of ['700', '1600']) {
    await curseur.fill(v);
    const [trait, cadre] = [await graphique.locator('.groupes-curseur').boundingBox(), await graphique.locator('.groupes-dessin').boundingBox()];
    if (!trait || !cadre) throw new Error('dessin absent');
    expect(Math.abs(trait.x + trait.width / 2 - (v === '700' ? cadre.x : cadre.x + cadre.width))).toBeLessThan(2);
  }
  expect((await new AxeBuilder({ page }).include('.carte').analyze()).violations.map((v) => v.id)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('l’autre étude remplace la première, et ses sources sont citées', async ({ page }) => {
  await ouvrir(page, CHEMIN);
  await attendre3D(page);
  await ouvrirCarte(page, 'femmes-et-hommes');
  const carte = page.locator('.carte');
  await expect(carte).toContainText('482 femmes et 445 hommes, Pays-Bas');
  await carte.getByRole('radio', { name: '21 à 89 ans' }).check();
  await expect(carte).toContainText('287 femmes et 177 hommes, États-Unis');
  await expect(carte).not.toContainText('Pays-Bas');
  await expect(carte.locator('.groupes-dessin > svg').first().locator('.trait')).toHaveCount(2); // jamais quatre courbes ensemble
  await carte.getByText('D’où viennent ces courbes').click();
  await expect(carte.locator('details[open] .sources a')).toHaveCount(2);
  await expect(carte.locator('details[open]')).toContainText('ne se comparent pas');
});

test('sans script, le graphique se lit à son volume de départ, bien placé', async ({ browser, baseURL }) => {
  const contexte = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexte.newPage();
  const erreurs = await ouvrir(page, `${baseURL ?? ''}${CHEMIN}`);
  await expect(page.locator('.groupes')).toContainText(/78\s% des cerveaux de femmes/);
  await expect(page.locator('.groupes input:visible')).toHaveCount(0);
  const cadre = await page.locator('.groupes-dessin').boundingBox();
  const trait = await page.locator('.groupes-curseur').boundingBox();
  if (!trait || !cadre) throw new Error('dessin absent');
  expect((trait.x - cadre.x) / cadre.width).toBeCloseTo(0.556, 2);
  expect(erreurs).toEqual([]); // aucun style refusé par la protection du site
  await contexte.close();
});
