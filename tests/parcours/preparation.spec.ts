import { expect, test, type Page } from '@playwright/test';
import { attendre3D, ouvrir, versEchelle } from './outils';

const demandes = (page: Page): string[] => {
  const adresses: string[] = [];
  page.on('request', (r) => { adresses.push(new URL(r.url()).pathname); });
  return adresses;
};
const MODELE = /cerveau-\d+k\.glb$/;

test('l’accueil prépare la visite, qui ne retélécharge pas le cerveau', async ({ page }) => {
  const vues = demandes(page);
  const erreurs = await ouvrir(page, '/fr/');
  expect(vues.some((a) => MODELE.test(a))).toBe(false); // le premier écran passe d'abord
  const attendue = page.waitForResponse((r) => /machine-\dk\.webp$/.test(r.url()), { timeout: 30_000 }); // le dernier fichier
  await (await attendue).finished();
  expect(vues.filter((a) => MODELE.test(a))).toHaveLength(1);
  await page.getByRole('link', { name: 'Explorer le cerveau' }).click();
  await attendre3D(page);
  const recus = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => ({ nom: r.name, octets: (r as PerformanceResourceTiming).transferSize })));
  const prets = recus.filter(({ nom }) => /\/cerveau-v2\/.*(\.glb|-\dk\.webp|proximite\.json)$/.test(nom)); // le cortex, préparé ensuite, ne compte pas
  expect(prets).toHaveLength(5);
  expect(prets.filter(({ octets }) => octets > 0)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('en version légère, le cerveau vu de l’extérieur prépare le cortex avant qu’on y plonge', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', '{"image":"legere","entreeVue":true}'); });
  const modele = page.waitForResponse((r) => /cortex-leger\.glb$/.test(r.url()), { timeout: 30_000 }); // sans aucun geste
  const erreurs = await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  await (await modele).finished();
  await page.waitForTimeout(3000); // la carte graphique prépare la vue
  const vues = demandes(page);
  await versEchelle(page, 'cortex');
  await expect(page.getByRole('status')).toHaveText(/six couches du cortex/, { timeout: 10_000 });
  expect(vues.filter((a) => a.includes('/cortex-v1/') && !a.endsWith('.webp'))).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('en version fine, le cortex attend qu’on entre dans le cerveau', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', '{"image":"fine","entreeVue":true}'); });
  const vues = demandes(page);
  await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  await page.waitForTimeout(3000);
  expect(vues.filter((a) => /cortex-(leger|fin)\.glb$/.test(a))).toEqual([]);
});

test('en « Sans 3D », l’accueil ne prépare rien', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', '{"image":"texte"}'); });
  const vues = demandes(page);
  await ouvrir(page, '/fr/');
  await page.getByRole('link', { name: 'Explorer le cerveau' }).hover();
  await page.waitForTimeout(4500);
  expect(vues.filter((a) => /\.glb$|-\dk\.webp$|proximite|code-3d/.test(a))).toEqual([]);
});
