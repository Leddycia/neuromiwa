// La version sans 3D : le même contenu, les mêmes gestes, avec des images et une courbe à la place du modèle.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { attendre3D, ouvrir, ouvrirCarte, visite } from './outils';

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
  const envoyer = page.getByRole('button', { name: 'Envoyer une entrée' });
  await envoyer.click();
  await expect(page.locator('.explication')).toContainText('Une entrée seule s’efface vite');
  await expect(page.locator('.courbe')).toBeVisible();
  await expect(page.locator('.courbe-entree')).toHaveCount(1);
  await envoyer.click();
  await envoyer.click();
  await expect(page.locator('.courbe-entree')).toHaveCount(3);
  await expect(page.locator('.explication')).toContainText('Vos entrées se sont additionnées', { timeout: 8000 });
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
  await page.getByRole('button', { name: 'Envoyer une entrée' }).click();
  expect(await page.locator('.courbe-trait').evaluate((t: SVGPathElement) => t.getBBox().y)).toBeGreaterThan(50);
  await page.waitForTimeout(4000);
  await expect(page.locator('.explication')).toContainText('Une entrée seule s’efface vite');
});

test('si la 3D ne se charge pas, le geste et les images restent là', async ({ page }) => {
  await page.route('**/*.glb', (route) => route.abort());
  await page.goto('/fr/neurone/');
  await sansModele(page, 'panne');
  await page.getByRole('button', { name: 'Envoyer une entrée' }).click();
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
  await page.getByRole('button', { name: 'Structures' }).click();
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
  await page.getByRole('button', { name: 'Envoyer une entrée' }).click();
  await expect(page.locator('.courbe')).toBeVisible();
  await expect(icone).toHaveCount(0);
  await expect(page).toHaveURL(/\/fr\/neurone\/$/);
  await expect(page.getByRole('button', { name: 'Envoyer une entrée' })).toBeFocused();
});

test('sans 3D, chaque partie de la synapse a son image, et on remonte au neurone', async ({ page }, info) => {
  await preferer(page, TEXTE);
  const erreurs = await ouvrir(page, '/fr/synapse/recepteurs/');
  await sansModele(page);
  const suffixe = info.project.name === 'telephone' ? '-etroite' : '';
  await expect.poll(() => nomImage(page)).toBe(`synapse-recepteurs${suffixe}.webp`);
  await expect(page.getByRole('img', { name: /Emplacement dans la synapse : / })).toBeVisible();
  expect((await pese(page)).noms.filter((x) => /\.(glb|ktx2|bin)$/.test(x))).toEqual([]);
  await page.getByRole('link', { name: 'Remonter au neurone' }).click();
  await expect(page).toHaveURL(/\/fr\/neurone\/$/);
  expect(erreurs).toEqual([]);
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
  await expect(page.getByRole('button', { name: 'Charger la 3D' })).toBeVisible();
});

test('demander la 3D pendant la courbe la charge, et le geste continue avec elle', async ({ page }) => {
  await preferer(page, TEXTE);
  const erreurs = await ouvrir(page, '/fr/neurone/');
  await sansModele(page);
  await page.getByRole('button', { name: 'Envoyer une entrée' }).click();
  await page.getByRole('button', { name: 'Charger la 3D' }).click();
  await attendre3D(page);
  await expect(page.locator('.courbe')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Envoyer une entrée' })).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('l’introduction se revoit en images, une couche à la fois', async ({ page }) => {
  await preferer(page, TEXTE);
  const erreurs = await ouvrir(page, '/fr/cerveau/');
  await sansModele(page);
  await page.locator('.outils button').click();
  await page.getByRole('button', { name: 'Revoir l’introduction' }).click();
  await expect(page.getByText('Vous allez entrer dans un cerveau humain.')).toBeVisible();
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
  await page.getByRole('button', { name: 'Commencer la visite' }).click();
  await expect(page.locator('.traversee')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Structures' })).toBeVisible();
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

test('« Texte seul » choisi avant la première visite mène droit au cerveau', async ({ page }) => {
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
