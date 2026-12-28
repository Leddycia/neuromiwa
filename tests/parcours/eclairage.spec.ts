// La carte « femmes et hommes » : une carte sur le cerveau en général, sans structure isolée.
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { attendre3D, changerLangue, ouvrir, ouvrirCarte, visite } from './outils';

const CHEMIN = '/fr/cerveau/femmes-et-hommes/';
const TITRE = 'Cerveaux de femmes et d’hommes';

test('de la liste à la carte, ses sources, puis retour au cerveau', async ({ page, isMobile }) => {
  const erreurs = await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  await page.getByRole('button', { name: 'Liste des parties' }).click();
  await page.getByRole('link', { name: TITRE }).click();
  await expect(page).toHaveURL(new RegExp(`${CHEMIN}$`));
  await expect(page.locator('.repere')).toHaveCount(isMobile ? 1 : 0); // sur téléphone, la carte attend derrière son icône
  await ouvrirCarte(page, 'femmes-et-hommes');
  await expect(page.getByRole('heading', { name: TITRE })).toBeFocused();
  await expect(page.locator('.carte')).toContainText(/environ 11\s%/);
  await page.getByText('En savoir plus').click();
  await expect(page.locator('details[open] .sources a')).toHaveCount(4);
  await expect(page.getByText('Et dans l’IA ?')).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.goBack();
  await expect(page.locator('.carte, .repere')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('d’une structure à cette carte, le cerveau entier revient', async ({ page }) => {
  await ouvrir(page, '/fr/cerveau/hippocampe-gauche/');
  await attendre3D(page);
  const regle = (): Promise<string | null> => page.locator('.regle svg').getAttribute('width'); // la longueur du trait suit la distance de la caméra
  await page.waitForTimeout(1700); // fin du déplacement de la caméra
  const surStructure = await regle();
  await page.getByRole('button', { name: 'Liste des parties' }).click();
  await page.getByRole('link', { name: TITRE }).click();
  await ouvrirCarte(page, 'femmes-et-hommes');
  await expect.poll(regle).not.toBe(surStructure); // la caméra a quitté l'hippocampe
});

test('une adresse partagée, dans les trois langues, et la carte se ferme au clavier', async ({ page, isMobile }) => {
  await ouvrir(page, '/en/cerveau/femmes-et-hommes/');
  await attendre3D(page);
  await expect(page).toHaveTitle(/Women’s and men’s brains/);
  await ouvrirCarte(page, 'femmes-et-hommes');
  await expect(page.getByRole('heading', { name: 'Women’s and men’s brains' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.carte')).toHaveCount(0);
  if (isMobile) await expect(page.locator('.repere')).toBeFocused();
  await ouvrir(page, '/en/cerveau/femmes-et-hommes/');
  await changerLangue(page, 'Kreyòl');
  await expect(page).toHaveURL(/\/ht\/cerveau\/femmes-et-hommes\/$/);
  await ouvrirCarte(page, 'femmes-et-hommes');
  await expect(page.getByRole('heading', { name: 'Sèvo fanm ak sèvo gason' })).toBeVisible();
});

test('miroir ouvert, la carte prend la place de la comparaison, puis la rend', async ({ page }) => {
  await ouvrir(page, `${CHEMIN}#miroir`);
  await attendre3D(page);
  await ouvrirCarte(page, 'femmes-et-hommes');
  await expect(page.getByRole('heading', { name: TITRE })).toBeVisible();
  await expect(page.locator('.comparaison')).toHaveCount(0);
  await expect(visite(page)).toHaveAttribute('data-miroir', 'true');
});

test('sans 3D ou sans script, la carte se lit en entier', async ({ page, browser }) => {
  await ouvrir(page, CHEMIN);
  await page.getByRole('button', { name: 'Réglages' }).click();
  await page.getByRole('radio', { name: 'Sans 3D' }).check();
  await page.getByRole('button', { name: 'Fermer', exact: true }).click();
  await expect(visite(page)).toHaveAttribute('data-phase', 'texte');
  await ouvrirCarte(page, 'femmes-et-hommes');
  await expect(page.getByText('les deux groupes se recouvrent largement')).toBeVisible();
  const contexte = await browser.newContext({ javaScriptEnabled: false });
  const nue = await contexte.newPage();
  await nue.goto(`${new URL(page.url()).origin}/fr/cerveau/`);
  await nue.getByRole('link', { name: TITRE }).click();
  await expect(nue.getByRole('heading', { name: TITRE })).toBeVisible();
  await expect(nue.getByText('les deux groupes se recouvrent largement')).toBeVisible();
  await contexte.close();
});
