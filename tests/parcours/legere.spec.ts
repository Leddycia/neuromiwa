// La version sans 3D : le même contenu, les mêmes gestes, avec des images et une courbe à la place du modèle.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { attendre3D, ouvrir, ouvrirCarte, versEchelle, visite } from './outils';

const TEXTE = { image: 'texte', entreeVue: true };
const preferer = async (page: Page, choix: object): Promise<void> => {
  await page.addInitScript((v) => { if (!sessionStorage.getItem('essai')) { sessionStorage.setItem('essai', '1'); localStorage.setItem('neuromiwa.preferences', JSON.stringify(v)); } }, choix);
};
const sansModele = (page: Page, phase = 'texte'): Promise<void> => expect(visite(page)).toHaveAttribute('data-phase', phase, { timeout: 20_000 });
// Tout ce que la page a demandé dans /3d/, en octets, et la liste des noms.
async function pese(page: Page): Promise<{ readonly octets: number; readonly noms: readonly string[] }> {
  return page.evaluate(() => {
    const demandes = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((r) => r.name.includes('/3d/'));
    return { octets: demandes.reduce((somme, r) => somme + r.encodedBodySize, 0), noms: demandes.map((r) => r.name.split('/3d/')[1] ?? '') };
  });
}
const imageMontree = (page: Page): ReturnType<Page['locator']> => page.locator('.fixe > div[data-arrivee="true"] img').last();
const nomImage = (page: Page): Promise<string> => imageMontree(page).evaluate((i: HTMLImageElement) => i.currentSrc.split('/').at(-1) ?? '');

test('sans 3D, trois entrées rapprochées déclenchent l’impulsion, et la courbe la montre', async ({ page }) => {
  await preferer(page, TEXTE);
  const erreurs = await ouvrir(page, '/fr/neurone/');
  await sansModele(page);
  await expect(page.locator('.courbe')).toHaveCount(0); // rien n'est montré avant le geste
  const envoyer = page.getByRole('button', { name: 'Envoyer un signal' });
  await envoyer.click();
  await expect(page.locator('.explication')).toContainText('Un signal seul s’efface vite');
  await expect(page.locator('.courbe')).toBeVisible();
  await expect(page.locator('.courbe-entree')).toHaveCount(1);
  await envoyer.click();
  await envoyer.click();
  await expect(page.locator('.courbe-entree')).toHaveCount(3);
  await expect(page.locator('.explication')).toContainText('Vos signaux se sont additionnés', { timeout: 8000 });
  // La courbe avance, puis s'arrête au bout de son cadre.
  await expect.poll(() => page.locator('#courbe-vue rect').getAttribute('width').then(Number), { timeout: 14_000 }).toBe(100);
  const sommet = await page.locator('.courbe-trait').evaluate((t: SVGPathElement) => t.getBBox().y);
  expect(sommet).toBeLessThan(25);
  expect(erreurs).toEqual([]);
});

test('une entrée seule ne suffit pas, et la courbe reste basse', async ({ page }) => {
  await preferer(page, TEXTE);
  await ouvrir(page, '/fr/neurone/');
  await sansModele(page);
  await page.getByRole('button', { name: 'Envoyer un signal' }).click();
  expect(await page.locator('.courbe-trait').evaluate((t: SVGPathElement) => t.getBBox().y)).toBeGreaterThan(50);
  await page.waitForTimeout(4000);
  await expect(page.locator('.explication')).toContainText('Un signal seul s’efface vite');
});

test('si la 3D ne se charge pas, le geste et les images restent là', async ({ page }) => {
  await page.route('**/*.glb', (route) => route.abort());
  await page.goto('/fr/neurone/');
  await sansModele(page, 'panne');
  await page.getByRole('button', { name: 'Envoyer un signal' }).click();
  await expect(page.locator('.courbe')).toBeVisible();
  await page.goto('/fr/cerveau/thalamus-gauche/');
  await sansModele(page, 'panne');
  await expect.poll(() => nomImage(page)).toMatch(/^cerveau-thalamus-gauche/);
});

test('sans 3D, la structure choisie est montrée dans son image, avec sa carte', async ({ page }, info) => {
  await preferer(page, TEXTE);
  const erreurs = await ouvrir(page, '/fr/cerveau/thalamus-gauche/');
  await sansModele(page);
  const suffixe = info.project.name === 'telephone' ? '-etroite' : '';
  await expect.poll(() => nomImage(page)).toBe(`cerveau-thalamus-gauche${suffixe}.webp`);
  await expect(page.getByRole('img', { name: /Emplacement dans le cerveau : Thalamus gauche/ })).toBeVisible();
  await ouvrirCarte(page, 'thalamus-gauche');
  await expect(page.locator('.carte')).toBeVisible();
  await page.keyboard.press('Escape');
  // Une autre structure : son image remplace la première.
  await page.getByRole('button', { name: 'Liste des parties' }).click();
  await page.locator('#liste').getByRole('link', { name: 'Cervelet, côté droit' }).click();
  await expect.poll(() => nomImage(page)).toBe(`cerveau-cervelet-droit${suffixe}.webp`);
  await expect(page.getByRole('img', { name: /Cervelet, côté droit/ })).toHaveCount(1);
  const { octets, noms } = await pese(page);
  expect(noms.filter((n) => /\.(glb|ktx2|bin)$/.test(n))).toEqual([]); // aucun modèle ni décor
  expect(octets).toBeLessThan(500_000);
  expect(erreurs).toEqual([]);
});

test('sur téléphone, sans 3D, l’icône est posée sur la structure, et laisse sa place à la courbe', async ({ page }, info) => {
  test.skip(info.project.name !== 'telephone', 'Les icônes n’existent que sur téléphone');
  await preferer(page, TEXTE);
  await ouvrir(page, '/fr/neurone/axone/'); // un lien partagé : aucune page où revenir
  await sansModele(page);
  const icone = page.locator('.repere[data-id="axone"]');
  await expect(icone).toBeVisible();
  const boite = await icone.boundingBox();
  expect(boite?.y).toBeGreaterThan(150);
  expect((boite?.y ?? 0) + (boite?.height ?? 0)).toBeLessThan(700);
  await page.getByRole('button', { name: 'Envoyer un signal' }).click();
  await expect(page.locator('.courbe')).toBeVisible();
  await expect(icone).toHaveCount(0);
  await expect(page).toHaveURL(/\/fr\/neurone\/$/);
  await expect(page.getByRole('button', { name: 'Envoyer un signal' })).toBeFocused();
});

test('sans 3D, chaque partie de la synapse a son image, et on remonte au neurone', async ({ page }, info) => {
  await preferer(page, TEXTE);
  const erreurs = await ouvrir(page, '/fr/synapse/recepteurs/');
  await sansModele(page);
  const suffixe = info.project.name === 'telephone' ? '-etroite' : '';
  await expect.poll(() => nomImage(page)).toBe(`synapse-recepteurs${suffixe}.webp`);
  await expect(page.getByRole('img', { name: /Emplacement dans la synapse : / })).toBeVisible();
  expect((await pese(page)).noms.filter((x) => /\.(glb|ktx2|bin)$/.test(x))).toEqual([]);
  await versEchelle(page, 'neurone');
  await expect(page).toHaveURL(/\/fr\/neurone\/$/);
  expect(erreurs).toEqual([]);
});

test('sans 3D, « Envoyer une impulsion » montre la transmission en images, puis la synapse revient au repos', async ({ page }, info) => {
  await preferer(page, TEXTE);
  const erreurs = await ouvrir(page, '/fr/synapse/');
  await sansModele(page);
  await expect(page.locator('.fixe')).toHaveCount(0); // rien ne joue avant le geste
  const suffixe = info.project.name === 'telephone' ? '-etroite' : '';
  await page.getByRole('button', { name: 'Envoyer une impulsion' }).click();
  await expect(page.locator('.explication')).toContainText('L’impulsion électrique suit l’axone du premier neurone');
  await expect(page.locator('.explication')).toContainText('Mouvements très ralentis');
  for (const etape of ['depart', 'arrivee', 'ouverture', 'traversee', 'reponse', 'retrait']) {
    await expect.poll(() => nomImage(page), { intervals: [100], timeout: 8000 }).toBe(`transmission-${etape}${suffixe}.webp`);
  }
  await expect(page.locator('.explication')).toContainText('s’ouvrent et libèrent des molécules');
  await expect(page.locator('.fixe')).toHaveCount(0, { timeout: 5000 });
  const { octets, noms } = await pese(page);
  expect(noms.filter((n) => /\.(glb|ktx2|bin)$/.test(n))).toEqual([]);
  expect(octets).toBeLessThan(700_000);
  expect(erreurs).toEqual([]);
});

test('une partie choisie : la transmission passe devant elle, puis la lui rend, sauf sur téléphone où elle prend sa place', async ({ page }, info) => {
  await preferer(page, TEXTE);
  await ouvrir(page, '/fr/synapse/recepteurs/');
  await sansModele(page);
  await expect.poll(() => nomImage(page)).toMatch(/^synapse-recepteurs/);
  await page.getByRole('button', { name: 'Envoyer une impulsion' }).click();
  await expect.poll(() => nomImage(page), { timeout: 8000 }).toMatch(/^transmission-/);
  if (info.project.name === 'telephone') await expect(page.locator('.fixe')).toHaveCount(0, { timeout: 15_000 });
  else await expect.poll(() => nomImage(page), { timeout: 15_000 }).toMatch(/^synapse-recepteurs/);
});

test('sans 3D, la force de la synapse change l’image au repos et toute la transmission', async ({ page }, info) => {
  await preferer(page, TEXTE);
  const erreurs = await ouvrir(page, '/fr/synapse/epine/');
  await sansModele(page);
  const suffixe = info.project.name === 'telephone' ? '-etroite' : '';
  if (info.project.name === 'telephone') await expect(page.locator('.repere')).toHaveCount(1);
  await page.locator('.crans label').first().click();
  await expect(page).toHaveURL(/\/fr\/synapse\/$/); // l'image de l'épine isolée cacherait le changement
  await expect.poll(() => nomImage(page)).toBe(`transmission-repos-faible${suffixe}.webp`);
  await expect(page.locator('.explication')).toContainText('peu de récepteurs');
  await page.getByRole('button', { name: 'Envoyer une impulsion' }).click();
  await expect.poll(() => nomImage(page), { intervals: [100], timeout: 8000 }).toBe(`transmission-arrivee-faible${suffixe}.webp`);
  await page.locator('.crans label').last().click(); // en pleine transmission : elle continue, avec l'autre force
  await expect.poll(() => nomImage(page), { intervals: [100], timeout: 12_000 }).toBe(`transmission-reponse-forte${suffixe}.webp`);
  await expect.poll(() => nomImage(page), { timeout: 8000 }).toBe(`transmission-repos-forte${suffixe}.webp`);
  await page.locator('.crans label').nth(1).click();
  await expect(page.locator('.fixe')).toHaveCount(0); // au réglage de départ, l'image générale suffit
  await expect(page.locator('.explication')).toContainText('réglage de départ');
  await expect(page.locator('.explication')).toBeEmpty({ timeout: 12_000 }); // l'explication de la transmission finie ne revient pas
  await page.locator('.versMachine').click();
  await expect(page.getByRole('group', { name: 'Force de la synapse. Poids : 0,5' })).toBeVisible(); // sur téléphone aussi, miroir ouvert
  expect((await pese(page)).octets).toBeLessThan(1_100_000); // deux séries d'images, demandées par le visiteur
  expect(erreurs).toEqual([]);
});

test('sur un petit écran, l’explication de la synapse ne couvre ni la fente ni les boutons', async ({ page }) => {
  await preferer(page, TEXTE);
  for (const [width, height] of [[360, 640], [780, 360]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/fr/synapse/');
    await sansModele(page);
    await page.getByRole('button', { name: 'Envoyer une impulsion' }).click();
    await expect(page.locator('.explication')).toContainText('s’ouvrent et libèrent des molécules', { timeout: 10_000 }); // le texte le plus long
    const place = await page.evaluate(() => {
      const e = document.querySelector('.explication')?.getBoundingClientRect() ?? new DOMRect();
      const croise = (r: DOMRect): boolean => r.left < e.right && r.right > e.left && r.top < e.bottom && r.bottom > e.top;
      const image = [...document.querySelectorAll<HTMLImageElement>('.fixe img')].at(-1);
      const hauteur = image ? image.naturalHeight * Math.max(innerWidth / image.naturalWidth, innerHeight / image.naturalHeight) : 0;
      return { couverts: [...document.querySelectorAll('.rang > *, .outils > *, .echelles, .fil')].filter((b) => croise(b.getBoundingClientRect())).length, haut: e.top, fente: innerHeight - hauteur * 0.525 }; // la fente finit à 47,5 % de l'image étroite, calée en bas
    });
    expect(place.couverts, `${width}x${height}`).toBe(0);
    if (height > width) expect(place.haut).toBeGreaterThan(place.fente);
  }
});

test('après une panne de la 3D, l’introduction se revoit quand même en images', async ({ page }) => {
  await page.route('**/*.glb', (route) => route.abort());
  await page.goto('/fr/cerveau/');
  await sansModele(page, 'panne');
  await page.locator('.outils button').click();
  await page.getByRole('button', { name: 'Revoir l’introduction' }).click();
  await page.getByRole('button', { name: 'Entrer', exact: true }).click();
  await expect.poll(() => nomImage(page)).toMatch(/^entree-peau/);
  await page.getByRole('button', { name: 'Couche suivante' }).click();
  await expect.poll(() => nomImage(page)).toMatch(/^entree-os/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.traversee')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Afficher en 3D' })).toBeVisible();
});

test('demander la 3D pendant la courbe la charge, et le geste continue avec elle', async ({ page }) => {
  await preferer(page, TEXTE);
  const erreurs = await ouvrir(page, '/fr/neurone/');
  await sansModele(page);
  await page.getByRole('button', { name: 'Envoyer un signal' }).click();
  await page.getByRole('button', { name: 'Afficher en 3D' }).click();
  await attendre3D(page);
  await expect(page.locator('.courbe')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Envoyer un signal' })).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('l’introduction se revoit en images, une couche à la fois', async ({ page }) => {
  await preferer(page, TEXTE);
  const erreurs = await ouvrir(page, '/fr/cerveau/');
  await sansModele(page);
  await page.locator('.outils button').click();
  await page.getByRole('button', { name: 'Revoir l’introduction' }).click();
  await expect(page.getByText('Vous allez traverser la tête, de la peau jusqu’au cerveau.')).toBeVisible();
  await page.getByRole('button', { name: 'Entrer', exact: true }).click();
  const suivante = page.getByRole('button', { name: 'Couche suivante' });
  await expect(suivante).toBeFocused(); // le clavier est déjà au bon endroit
  const vus: string[] = [];
  for (const couche of ['peau', 'os', 'dure-mere', 'liquide']) {
    await expect.poll(() => nomImage(page)).toMatch(new RegExp(`^entree-${couche}(-etroite)?\\.webp$`));
    vus.push(await page.locator('.couche-nom strong').innerText());
    await page.keyboard.press('Enter');
  }
  await expect.poll(() => nomImage(page)).toMatch(/^entree-cortex/);
  expect(new Set(vus).size).toBe(4);
  await expect(page.getByRole('button', { name: 'Passer l’introduction' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Explorer le cerveau' }).click();
  await expect(page.locator('.traversee')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Liste des parties' })).toBeVisible();
  await expect(page.locator('.fixe')).toHaveCount(0);
  const { octets, noms } = await pese(page);
  expect(noms.filter((n) => n.endsWith('.glb'))).toEqual([]);
  expect(octets).toBeLessThan(1_000_000); // l'introduction, puis la visite : deux fois 0,5 Mo
  expect(erreurs).toEqual([]);
});

test('en économie de données, la première visite commence par l’introduction en images', async ({ page }) => {
  await preferer(page, {});
  await page.addInitScript(() => { Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true }); });
  await ouvrir(page, '/fr/cerveau/');
  await sansModele(page);
  await expect(page.getByRole('button', { name: 'Entrer', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Entrer', exact: true }).click();
  await expect.poll(() => nomImage(page)).toMatch(/^entree-peau/);
  await page.getByRole('button', { name: 'Passer l’introduction' }).click();
  await expect(page.locator('.traversee')).toHaveCount(0);
  await page.reload(); // vue une fois : elle ne revient plus d'elle-même
  await sansModele(page);
  await expect(page.locator('.traversee')).toHaveCount(0);
});

test('« Sans 3D » choisi avant la première visite mène droit au cerveau', async ({ page }) => {
  await preferer(page, { image: 'texte' });
  await ouvrir(page, '/fr/cerveau/');
  await sansModele(page);
  await expect(page.locator('.traversee')).toHaveCount(0);
});

test('sans script, la page d’une structure montre son image', async ({ browser, baseURL }) => {
  const contexte = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexte.newPage();
  await page.goto(`${baseURL}/en/cerveau/thalamus-gauche/`);
  const image = page.getByRole('img', { name: /Location in the brain/ });
  await expect(image).toBeVisible();
  expect(await image.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300);
  await expect(page.locator('.carte')).toBeVisible();
  await contexte.close();
});

for (const langue of ['fr', 'ht', 'en']) {
  test(`accessibilité de la version sans 3D en « ${langue} »`, async ({ page }) => {
    await preferer(page, { ...TEXTE, mouvement: 'reduit' });
    await ouvrir(page, `/${langue}/neurone/`);
    await sansModele(page);
    await page.locator('.commandes .principal').click();
    await expect(page.locator('.courbe')).toBeVisible();
    const courbe = await new AxeBuilder({ page }).analyze();
    expect(courbe.violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    await ouvrir(page, `/${langue}/cerveau/thalamus-gauche/`);
    await expect(imageMontree(page)).toBeVisible();
    const image = await new AxeBuilder({ page }).analyze();
    expect(image.violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
}

test('sans 3D, une connexion coupée une fois sur chaque image passe inaperçue', async ({ page }) => {
  const demandes = new Map<string, number>();
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', '{"entreeVue":true,"image":"texte"}'); });
  await page.route(/\/3d\/.*\.webp$/, (r) => {
    const adresse = r.request().url();
    demandes.set(adresse, (demandes.get(adresse) ?? 0) + 1);
    return demandes.get(adresse) === 1 ? r.abort('connectionreset') : r.continue();
  });
  // Le milieu de l'écran : un fond uni pèse quelques centaines d'octets, une image plusieurs milliers.
  const { width = 0, height = 0 } = page.viewportSize() ?? {};
  const milieu = async (): Promise<number> => (await page.screenshot({ clip: { x: width / 2 - 80, y: height / 2 - 80, width: 160, height: 160 } })).length;
  for (const vue of ['cerveau', 'cortex', 'neurone', 'synapse', 'canaux']) {
    await page.goto(`/fr/${vue}/`);
    await expect(visite(page)).toHaveAttribute('data-phase', 'texte');
    await expect.poll(milieu, { message: vue, timeout: 8000 }).toBeGreaterThan(5000);
  }
  await page.goto('/fr/cerveau/thalamus-gauche/');
  await expect.poll(() => nomImage(page), { timeout: 8000 }).toMatch(/^cerveau-thalamus-gauche/);
  await expect(page.locator('.fixe > [data-arrivee="true"]')).toHaveCount(1);
});
