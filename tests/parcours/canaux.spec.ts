import { expect, test, type Page } from '@playwright/test';
import type { Moteur } from '@neuromiwa/engine';
import { attendre3D, ouvrir, ouvrirCarte, visite } from './outils';

const infos = (page: Page): Promise<ReturnType<Moteur['infos']>> => page.evaluate(() => (window as unknown as { neuromiwa: Moteur }).neuromiwa.infos());
const statut = (page: Page): ReturnType<Page['getByRole']> => page.getByRole('status');
// En points d'écran, depuis le haut.
const hauteurDe = (page: Page, id: string): Promise<number> => page.evaluate((point) => new Promise<number>((r) => {
  const { neuromiwa } = window as unknown as { neuromiwa: Moteur };
  const cesser = neuromiwa.suivre([{ id: point, face: 'cerveau' }], ([place]) => { if (!place) return; cesser(); r(place.y * neuromiwa.toile.clientHeight); });
}), id);
const nomImage = (page: Page): Promise<string | undefined> => page.locator('.fixe img').evaluateAll((l) => l.map((e) => (e as HTMLImageElement).currentSrc.split('/').at(-1)).at(-1)); // la précédente reste dessous
const FACE_A_LA_SYNAPSE = 'L’endroit où deux neurones communiquent';
const FACE_AUX_CANAUX = 'Trois canaux : des protéines qui laissent passer des ions';

const IMAGE_MAX_MS = 60; // jugée seule, comme les autres plongées (« pnpm fluidite »)
test('de la synapse aux molécules sans arrêt visible, puis retour avec le navigateur @fluidite', async ({ page }, projet) => {
  const erreurs = await ouvrir(page, '/fr/synapse/');
  await attendre3D(page);
  await page.waitForTimeout(3500); // le temps de regarder : les molécules se préparent
  await page.evaluate(() => {
    const suivi = { pire: 0, images: 0 };
    let avant = performance.now();
    const compter = (t: number): void => { suivi.pire = Math.max(suivi.pire, t - avant); suivi.images += 1; avant = t; requestAnimationFrame(compter); };
    requestAnimationFrame(compter);
    Object.assign(window, { suivi });
  });
  await page.locator('.echelles a[href="/fr/canaux/"]').click();
  await expect(page).toHaveURL(/\/fr\/canaux\/$/);
  await expect(page.locator('.commandes')).toBeFocused();
  await expect(statut(page)).toHaveText(FACE_AUX_CANAUX, { timeout: 10_000 });
  await page.waitForTimeout(1200);
  const { pire, images } = await page.evaluate(() => (window as unknown as { suivi: { pire: number; images: number } }).suivi);
  console.log(`plongée vers les molécules : ${images} images, la plus longue ${pire.toFixed(0)} ms`);
  if (projet.config.workers === 1) expect(pire).toBeLessThan(IMAGE_MAX_MS);
  await expect(page).toHaveTitle('Des molécules humaines | Neuromiwa');
  await page.goBack();
  await expect(statut(page)).toHaveText(FACE_A_LA_SYNAPSE, { timeout: 10_000 });
  await expect.poll(async () => (await infos(page)).scene).toBe('synapse');
  expect(erreurs).toEqual([]);
});

test('du cerveau jusqu’aux atomes : on atteint le bas de l’échelle', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/neurone/');
  await attendre3D(page);
  await page.locator('.echelles a[href="/fr/synapse/"]').click();
  await expect(statut(page)).toHaveText(FACE_A_LA_SYNAPSE, { timeout: 20_000 });
  await page.locator('.echelles a[href="/fr/canaux/"]').click();
  await expect(statut(page)).toHaveText(FACE_AUX_CANAUX, { timeout: 20_000 });
  await page.locator('.versStructures').click();
  await page.getByRole('link', { name: 'Filtre à potassium' }).click();
  await expect(page).toHaveURL(/\/fr\/canaux\/filtre\/$/);
  await ouvrirCarte(page, 'filtre');
  await expect(page.getByText('Ces sphères sont des atomes.')).toBeVisible();
  await expect.poll(() => page.locator('.regle').textContent(), { timeout: 10_000 }).toMatch(/(?<!\d)0,\d+\s*nm$/); // moins d'un nanomètre : la taille des atomes
  expect(erreurs).toEqual([]);
});

for (const mouvement of ['no-preference', 'reduce'] as const) {
  test(`une impulsion ouvre les canaux l’un après l’autre, et la page l’explique (mouvement : ${mouvement})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: mouvement });
    const erreurs = await ouvrir(page, '/fr/canaux/');
    await attendre3D(page);
    const explication = page.locator('.explication');
    await expect(explication).toBeEmpty();
    await page.getByRole('button', { name: 'Envoyer une impulsion' }).click();
    for (const [lieu, texte] of [['Le canal à sodium s’ouvre', 'Des ions sodium, des atomes chargés, entrent'], ['Le canal à potassium s’ouvre', 'des ions potassium sortent'], ['Le glutamate ouvre', 'du sodium et du calcium entrent']] as const) {
      await expect(statut(page)).toContainText(lieu, { timeout: 25_000 });
      await expect(explication).toContainText(texte);
      expect((await explication.boundingBox())?.y, 'le texte ne couvre pas les canaux').toBeGreaterThan(await hauteurDe(page, 'membrane') + 20);
    }
    await expect(statut(page)).toHaveText(FACE_AUX_CANAUX, { timeout: 25_000 });
    await expect(explication).toBeEmpty();
    expect(erreurs).toEqual([]);
  });
}

test('chaque partie s’ouvre par son adresse ou au toucher, et dit d’où vient sa forme', async ({ page }) => {
  for (const [id, origine] of [['sodium', 'La surface est calculée par ordinateur'], ['filtre', 'Place réelle des atomes, vue au microscope électronique'], ['membrane', 'Dessin explicatif : les lipides sont simplifiés']] as const) {
    await ouvrir(page, `/fr/canaux/${id}/`);
    await ouvrirCarte(page, id);
    await expect(page.getByText(origine)).toBeVisible();
  }
  await page.getByText('En savoir plus').click();
  await expect(page.locator('details[open] .sources a').first()).toHaveAttribute('href', /^https:/);
  await ouvrir(page, '/fr/canaux/');
  await attendre3D(page);
  await page.waitForTimeout(300);
  for (const id of ['nmda', 'filtre'] as const) {
    const place = await page.evaluate((point) => new Promise<{ x: number; y: number }>((r) => {
      const { neuromiwa } = window as unknown as { neuromiwa: Moteur };
      const cesser = neuromiwa.suivre([{ id: point, face: 'cerveau' }], ([p]) => { if (!p) return; cesser(); r({ x: p.x * neuromiwa.toile.clientWidth, y: p.y * neuromiwa.toile.clientHeight }); });
    }), id);
    await page.mouse.click(place.x, place.y);
    await expect(page).toHaveURL(new RegExp(`/fr/canaux/${id}/$`));
    await ouvrir(page, '/fr/canaux/');
    await attendre3D(page);
    await page.waitForTimeout(300);
  }
});

test('le miroir compare le canal à un transistor', async ({ page }) => {
  await ouvrir(page, '/fr/canaux/#miroir');
  await attendre3D(page);
  await ouvrirCarte(page, 'transistor', 'machine');
  await expect(page.locator('.comparaison')).toContainText('Transistor');
  await expect(page.locator('.comparaison')).toContainText('Ressemblance partielle');
  await expect(page.locator('.comparaison .suivante'), 'une seule comparaison ici : aucun bouton pour en voir une autre').toHaveCount(0);
});

test('sans 3D, l’ouverture des canaux se voit en images, et chaque partie a la sienne', async ({ page }, info) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', JSON.stringify({ image: 'texte', entreeVue: true })); });
  const fichiers: string[] = [];
  page.on('request', (r) => { fichiers.push(r.url()); });
  const suffixe = info.project.name === 'telephone' ? '-etroite' : '';
  const erreurs = await ouvrir(page, '/fr/canaux/');
  await expect(page.getByRole('heading', { name: 'Des molécules humaines' })).toBeVisible();
  await page.getByRole('button', { name: 'Envoyer une impulsion' }).click();
  for (const [etape, texte] of [['sodium', 'Des ions sodium, des atomes chargés, entrent'], ['potassium', 'des ions potassium sortent'], ['glutamate', 'ouvre le récepteur NMDA'], ['nmda', 'ouvre le récepteur NMDA']] as const) {
    await expect.poll(() => nomImage(page), { intervals: [100], timeout: 9000 }).toBe(`canaux-etape-${etape}${suffixe}.webp`);
    await expect(page.locator('.explication')).toContainText(texte);
  }
  await expect(page.locator('.fixe')).toHaveCount(0, { timeout: 6000 });
  await page.locator('.echelles a[href="/fr/synapse/"]').click(); // un geste ne passe pas d'une échelle à l'autre
  await expect(page.getByRole('heading', { name: 'Une synapse humaine' })).toBeVisible();
  await expect(page.locator('.explication')).toBeEmpty();
  await ouvrir(page, '/fr/canaux/filtre/');
  await expect.poll(() => nomImage(page)).toBe(`canaux-filtre${suffixe}.webp`);
  expect(fichiers.filter((f) => /\.glb/.test(f))).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('sans 3D sur un petit écran, l’explication ne couvre ni les boutons ni les canaux', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', JSON.stringify({ image: 'texte', entreeVue: true })); });
  for (const [width, height] of [[360, 640], [780, 360]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/fr/canaux/');
    await page.getByRole('button', { name: 'Envoyer une impulsion' }).click();
    await expect(page.locator('.explication')).toContainText('réunies pour l’image', { timeout: 15_000 }); // le texte le plus long
    const place = await page.evaluate(() => {
      const e = document.querySelector('.explication')?.getBoundingClientRect() ?? new DOMRect();
      const croise = (r: DOMRect): boolean => r.left < e.right && r.right > e.left && r.top < e.bottom && r.bottom > e.top;
      const hauteur = 832 * Math.max(innerWidth / 384, innerHeight / 832); // l'image étroite, calée en bas
      return { couverts: [...document.querySelectorAll('.rang > *, .outils button')].filter((b) => croise(b.getBoundingClientRect())).length, haut: e.top, canaux: innerHeight - hauteur * 0.51 }; // ils finissent à 49 % de l'image
    });
    expect(place.couverts, `${width}x${height}`).toBe(0);
    if (height > width) expect(place.haut).toBeGreaterThan(place.canaux);
  }
});

test('poids : la page des canaux tient dans le budget', async ({ page }, projet) => {
  let octets = 0;
  page.on('response', (r) => { void r.request().sizes().then((t) => { octets += t.responseBodySize; }).catch(() => undefined); });
  await page.goto('/fr/canaux/');
  await attendre3D(page);
  await page.waitForLoadState('networkidle');
  const { triangles } = await infos(page);
  console.log(`${projet.project.name} : canaux ${(octets / 1e6).toFixed(2)} Mo transférés, ${triangles} triangles`);
  expect(octets).toBeLessThanOrEqual(projet.project.name === 'telephone' ? 3e6 : 6e6);
});

test('quand l’écran tourne, les canaux gardent la même place à l’image', async ({ page }) => {
  await ouvrir(page, '/fr/canaux/');
  await attendre3D(page);
  const mesurer = (): Promise<[number, number]> => page.evaluate(() => { const { neuromiwa } = window as unknown as { neuromiwa: Moteur }; return [neuromiwa.toile.clientWidth, Math.round(neuromiwa.infos().eloignement * 10) / 10]; });
  for (const [width, height] of [[390, 830], [830, 390]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(mesurer).toEqual([width, 1]); // la nouvelle largeur d'abord : sans elle, la mesure précédente suffirait
  }
  await expect(visite(page)).toHaveAttribute('data-phase', 'prete');
});
