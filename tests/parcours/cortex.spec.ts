import { expect, test, type Page } from '@playwright/test';
import type { Moteur } from '@neuromiwa/engine';
import { attendre3D, ouvrir, ouvrirCarte, versEchelle, visite } from './outils';

const infos = (page: Page): Promise<ReturnType<Moteur['infos']>> => page.evaluate(() => (window as unknown as { neuromiwa: Moteur }).neuromiwa.infos());
const statut = (page: Page): ReturnType<Page['getByRole']> => page.getByRole('status');
const placeDe = (page: Page, id: string): Promise<{ x: number; y: number }> => page.evaluate((point) => new Promise<{ x: number; y: number }>((r) => {
  const { neuromiwa } = window as unknown as { neuromiwa: Moteur };
  const cesser = neuromiwa.suivre([{ id: point, face: 'cerveau' }], ([p]) => { if (!p) return; cesser(); r({ x: p.x * neuromiwa.toile.clientWidth, y: p.y * neuromiwa.toile.clientHeight }); });
}), id);
const nomImage = (page: Page): Promise<string | undefined> => page.locator('.fixe img').evaluateAll((l) => l.map((e) => (e as HTMLImageElement).currentSrc.split('/').at(-1)).at(-1)); // la précédente reste dessous
const FACE_AU_CORTEX = 'Les six couches du cortex, de la surface à la substance blanche';
const FACE_AU_NEURONE = 'Une cellule nerveuse, dans le cortex';

const IMAGE_MAX_MS = 60; // jugée seule, comme les autres plongées (« pnpm fluidite »)
test('du cerveau au cortex, puis au neurone, sans arrêt visible @fluidite', async ({ page }, projet) => {
  const erreurs = await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  for (const [scene, texte, titre] of [['cortex', FACE_AU_CORTEX, 'Un fragment de cortex humain | Neuromiwa'], ['neurone', FACE_AU_NEURONE, 'Un neurone humain | Neuromiwa']] as const) {
    await page.waitForTimeout(3500); // le temps de regarder : la vue suivante se prépare
    await page.evaluate(() => {
      const suivi = { pire: 0, images: 0 };
      let avant = performance.now();
      const compter = (t: number): void => { suivi.pire = Math.max(suivi.pire, t - avant); suivi.images += 1; avant = t; requestAnimationFrame(compter); };
      requestAnimationFrame(compter);
      Object.assign(window, { suivi });
    });
    await versEchelle(page, scene);
    await expect(page).toHaveURL(new RegExp(`/fr/${scene}/$`));
    await expect(page.locator('.commandes')).toBeFocused();
    await expect(statut(page)).toHaveText(texte, { timeout: 10_000 });
    await page.waitForTimeout(1200);
    const { pire, images } = await page.evaluate(() => (window as unknown as { suivi: { pire: number; images: number } }).suivi);
    console.log(`plongée vers « ${scene} » : ${images} images, la plus longue ${pire.toFixed(0)} ms`);
    if (projet.config.workers === 1) expect(pire).toBeLessThan(IMAGE_MAX_MS);
    await expect(page).toHaveTitle(titre);
  }
  await page.goBack();
  await expect(statut(page)).toHaveText(FACE_AU_CORTEX, { timeout: 10_000 });
  await expect.poll(async () => (await infos(page)).scene).toBe('cortex');
  expect(erreurs).toEqual([]);
});

test('chaque couche s’ouvre par son adresse ou au toucher, et dit combien de cellules elle contient', async ({ page }) => {
  for (const [chemin, id, mesure] of [['/fr/cortex/couche-4/', 'couche-4', /6\s568 cellules dans cette partie du fragment/], ['/ht/cortex/couche-1/', 'couche-1', /3\s657 selil/], ['/en/cortex/substance-blanche/', 'substance-blanche', /13,946 cells/]] as const) {
    await ouvrir(page, chemin);
    await ouvrirCarte(page, id);
    await expect(page.getByText(mesure)).toBeVisible();
  }
  await page.getByText('Learn more').click();
  await expect(page.locator('details[open] .sources a').first()).toHaveAttribute('href', /^https:/);
  for (const id of ['couche-2', 'couche-5'] as const) {
    await ouvrir(page, '/fr/cortex/');
    await attendre3D(page);
    await page.waitForTimeout(300);
    const { x, y } = await placeDe(page, id);
    await page.mouse.click(x, y);
    await expect(page).toHaveURL(new RegExp(`/fr/cortex/${id}/$`));
  }
});

test('un fragment mince se regarde de face : aucun bouton ne propose de le voir de côté', async ({ page }) => {
  await ouvrir(page, '/fr/cortex/');
  await attendre3D(page);
  await expect(page.getByRole('button', { name: 'Liste des parties' })).toBeVisible();
  await expect(page.locator('.versAngle')).toHaveCount(0);
});

test('le miroir compare la couche du cortex à la couche d’un réseau', async ({ page }) => {
  await ouvrir(page, '/fr/cortex/#miroir');
  await attendre3D(page);
  await ouvrirCarte(page, 'couche', 'machine');
  await expect(page.locator('.comparaison')).toContainText('Couche d’un réseau');
  await expect(page.locator('.comparaison')).toContainText('Ressemblance trompeuse');
});

test('sans 3D, chaque couche a son image, et aucun modèle n’est demandé', async ({ page }, info) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', JSON.stringify({ image: 'texte', entreeVue: true })); });
  const suffixe = info.project.name === 'telephone' ? '-etroite' : '';
  const fichiers: string[] = [];
  page.on('request', (r) => { fichiers.push(r.url()); });
  const erreurs = await ouvrir(page, '/fr/cortex/couche-3/');
  await expect.poll(() => nomImage(page)).toBe(`cortex-couche-3${suffixe}.webp`);
  await ouvrir(page, '/fr/cortex/substance-blanche/');
  await expect.poll(() => nomImage(page)).toBe(`cortex-substance-blanche${suffixe}.webp`);
  expect(fichiers.filter((f) => /\.glb|cellules-/.test(f))).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('poids : la page du cortex tient dans le budget', async ({ page }, projet) => {
  let octets = 0;
  page.on('response', (r) => { void r.request().sizes().then((t) => { octets += t.responseBodySize; }).catch(() => undefined); });
  await page.goto('/fr/cortex/');
  await attendre3D(page);
  await page.waitForLoadState('networkidle');
  const { triangles } = await infos(page);
  console.log(`${projet.project.name} : cortex ${(octets / 1e6).toFixed(2)} Mo transférés, ${triangles} triangles`);
  expect(octets).toBeLessThanOrEqual(projet.project.name === 'telephone' ? 3e6 : 6e6);
  expect(triangles).toBeLessThanOrEqual(projet.project.name === 'telephone' ? 250_000 : 600_000);
});

test('quand l’écran tourne, le fragment garde la même place à l’image', async ({ page }) => {
  await ouvrir(page, '/fr/cortex/');
  await attendre3D(page);
  const mesurer = (): Promise<[number, number]> => page.evaluate(() => { const { neuromiwa } = window as unknown as { neuromiwa: Moteur }; return [neuromiwa.toile.clientWidth, Math.round(neuromiwa.infos().eloignement * 10) / 10]; });
  for (const [width, height] of [[390, 830], [830, 390]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(mesurer).toEqual([width, 1]); // la nouvelle largeur d'abord : sans elle, la mesure précédente suffirait
  }
  await expect(visite(page)).toHaveAttribute('data-phase', 'prete');
});
