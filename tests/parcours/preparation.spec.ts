import { expect, test, type Page } from '@playwright/test';
import { attendre3D, ouvrir } from './outils';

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
  await page.getByRole('link', { name: 'Visiter le cerveau' }).click();
  await attendre3D(page);
  const recus = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => ({ nom: r.name, octets: (r as PerformanceResourceTiming).transferSize })));
  const prets = recus.filter(({ nom }) => /\.glb$|-\dk\.webp$|proximite/.test(nom));
  expect(prets).toHaveLength(5);
  expect(prets.filter(({ octets }) => octets > 0)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('en « Texte seul », l’accueil ne prépare rien', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', '{"image":"texte"}'); });
  const vues = demandes(page);
  await ouvrir(page, '/fr/');
  await page.getByRole('link', { name: 'Visiter le cerveau' }).hover();
  await page.waitForTimeout(4500);
  expect(vues.filter((a) => /\.glb$|-\dk\.webp$|proximite|code-3d/.test(a))).toEqual([]);
});
