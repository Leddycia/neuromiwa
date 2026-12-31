import { expect, test, type Locator, type Page } from '@playwright/test';
import type { Moteur } from '@neuromiwa/engine';
import { attendre3D, ouvrir, ouvrirCarte, versEchelle, visite } from './outils';

const infos = (page: Page): Promise<ReturnType<Moteur['infos']>> => page.evaluate(() => (window as unknown as { neuromiwa: Moteur }).neuromiwa.infos());
const statut = (page: Page): ReturnType<Page['getByRole']> => page.getByRole('status');
// En points d'écran, depuis le haut.
const hauteurDeLaFente = (page: Page): Promise<number> => page.evaluate(() => new Promise<number>((r) => {
  const { neuromiwa } = window as unknown as { neuromiwa: Moteur };
  const cesser = neuromiwa.suivre([{ id: 'fente', face: 'cerveau' }], ([place]) => { if (!place) return; cesser(); r(place.y * neuromiwa.toile.clientHeight); });
}));
const FACE_AU_NEURONE = 'Une cellule nerveuse, dans le cortex';
const FACE_A_LA_SYNAPSE = 'L’endroit où deux neurones communiquent';

const IMAGE_MAX_MS = 60; // jugée seule, comme la plongée vers le neurone (« pnpm fluidite »)
test('du neurone à la synapse sans arrêt visible, puis retour avec le navigateur @fluidite', async ({ page }, projet) => {
  const erreurs = await ouvrir(page, '/fr/neurone/');
  await attendre3D(page);
  await page.waitForTimeout(3500); // le temps de regarder : la synapse se prépare
  await page.evaluate(() => {
    const suivi = { pire: 0, images: 0 };
    let avant = performance.now();
    const compter = (t: number): void => { suivi.pire = Math.max(suivi.pire, t - avant); suivi.images += 1; avant = t; requestAnimationFrame(compter); };
    requestAnimationFrame(compter);
    Object.assign(window, { suivi });
  });
  await versEchelle(page, 'synapse');
  await expect(page).toHaveURL(/\/fr\/synapse\/$/);
  await expect(page.locator('.commandes')).toBeFocused(); // le lien a disparu : le clavier reste sur la visite
  await expect(statut(page)).toHaveText(FACE_A_LA_SYNAPSE, { timeout: 10_000 });
  await page.waitForTimeout(1200);
  const { pire, images } = await page.evaluate(() => (window as unknown as { suivi: { pire: number; images: number } }).suivi);
  console.log(`plongée vers la synapse : ${images} images, la plus longue ${pire.toFixed(0)} ms`);
  if (projet.config.workers === 1) expect(pire).toBeLessThan(IMAGE_MAX_MS);
  await expect(page.locator('.voile')).toHaveCount(0);
  await expect(page).toHaveTitle('Une synapse humaine | Neuromiwa');
  await page.goBack();
  await expect(statut(page)).toHaveText(FACE_AU_NEURONE, { timeout: 10_000 });
  await expect.poll(async () => (await infos(page)).scene).toBe('neurone');
  expect(erreurs).toEqual([]);
});

test('les trois échelles se suivent, du cerveau à la synapse et retour', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/synapse/');
  await attendre3D(page);
  await versEchelle(page, 'neurone');
  await expect(statut(page)).toHaveText(FACE_AU_NEURONE, { timeout: 20_000 });
  await versEchelle(page, 'cerveau');
  await expect.poll(async () => { const i = await infos(page); return [i.scene, i.enPassage]; }, { timeout: 30_000 }).toEqual(['cerveau', false]);
  await versEchelle(page, 'neurone');
  await expect(statut(page)).toHaveText(FACE_AU_NEURONE, { timeout: 20_000 });
  await versEchelle(page, 'synapse');
  await expect(statut(page)).toHaveText(FACE_A_LA_SYNAPSE, { timeout: 20_000 });
  expect(erreurs).toEqual([]);
});

for (const mouvement of ['no-preference', 'reduce'] as const) {
  test(`une impulsion ouvre les vésicules, et la page explique ce qui se passe (mouvement : ${mouvement})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: mouvement });
    const erreurs = await ouvrir(page, '/fr/synapse/');
    await attendre3D(page);
    await page.getByRole('button', { name: 'Envoyer une impulsion' }).click();
    await expect(statut(page)).toHaveText('Impulsion envoyée : elle rejoint la synapse', { timeout: 10_000 });
    await expect(page.getByText('Mouvements très ralentis')).toBeVisible(); // le ralenti se dit, même quand rien d'autre ne bouge
    const explication = page.locator('.explication');
    await expect(explication).not.toBeEmpty();
    await expect(statut(page)).toHaveText('Des molécules passent vers l’autre neurone', { timeout: 10_000 });
    await expect(explication).toContainText('molécules');
    expect((await explication.boundingBox())?.y, 'le texte ne couvre pas la fente, où passent les molécules').toBeGreaterThan(await hauteurDeLaFente(page) + 20);
    await expect(statut(page)).toHaveText(FACE_A_LA_SYNAPSE, { timeout: 15_000 });
    await expect(explication).toBeEmpty();
    expect(erreurs).toEqual([]);
  });
}

test('téléphone couché, l’explication ne couvre ni le titre ni les boutons', async ({ page }) => {
  for (const [width, height] of [[780, 360], [700, 340], [667, 375]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/fr/synapse/');
    await attendre3D(page);
    await page.getByRole('button', { name: 'Envoyer une impulsion' }).click();
    await expect(page.locator('.explication')).toContainText('Quelques petites bulles', { timeout: 15_000 }); // le texte le plus long
    const couverts = await page.evaluate(() => {
      const e = document.querySelector('.explication')?.getBoundingClientRect() ?? new DOMRect();
      return [...document.querySelectorAll('.rang > *, .outils > *, .entete [role="status"]')].filter((b) => {
        const texte = document.createRange(); // les mots, pas la place vide à côté
        texte.selectNodeContents(b);
        const r = b.matches('[role]') && !b.matches('.rang > *') ? texte.getBoundingClientRect() : b.getBoundingClientRect();
        return r.left < e.right && r.right > e.left && r.top < e.bottom && r.bottom > e.top;
      }).map((b) => b.textContent);
    });
    expect(couverts, `${width}x${height}`).toEqual([]);
  }
});

test('la force de la synapse se règle sur la ligne du geste, s’explique, et règle aussi le poids', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/synapse/');
  await attendre3D(page);
  const [reglage, explication] = [page.getByRole('group', { name: /^Force de la synapse/ }), page.locator('.explication')];
  const [faible, moyenne, forte] = ['Faible', 'Moyenne', 'Forte'].map((name) => reglage.getByRole('radio', { name })) as [Locator, Locator, Locator];
  await expect(moyenne).toBeChecked();
  const haut = async (l: Locator): Promise<number> => (await l.boundingBox())?.y ?? NaN;
  expect(await haut(reglage), 'une ligne de plus ferait monter l’explication sur la fente').toBeCloseTo(await haut(page.getByRole('button', { name: 'Envoyer une impulsion' })), 0);
  await reglage.locator('label').last().click(); // on touche le carré, comme un visiteur
  await expect(forte).toBeChecked();
  await expect(explication).toContainText('davantage de récepteurs');
  expect(await haut(explication), 'le texte ne couvre pas la fente').toBeGreaterThan(await hauteurDeLaFente(page) + 20);
  await page.getByRole('button', { name: 'Envoyer une impulsion' }).click();
  await expect(explication).toContainText('suit l’axone du premier neurone', { timeout: 10_000 }); // le dernier geste a la parole
  await page.getByRole('button', { name: 'Comparer à l’IA' }).click();
  await expect(page.getByRole('group', { name: 'Force de la synapse. Poids : 0,8' })).toBeVisible();
  await forte.focus();
  await page.keyboard.press('ArrowRight'); // au clavier, on revient au premier
  await expect(faible).toBeChecked();
  await expect(page.getByText('Poids : 0,2').last()).toBeVisible();
  await page.locator('.versMachine').click(); // referme le miroir
  await versEchelle(page, 'neurone');
  await expect(statut(page)).toHaveText(FACE_AU_NEURONE, { timeout: 20_000 });
  await expect(reglage).toHaveCount(0);
  await versEchelle(page, 'synapse');
  await expect(statut(page)).toHaveText(FACE_A_LA_SYNAPSE, { timeout: 20_000 });
  await expect(faible).toBeChecked(); // elle est gardée d'une échelle à l'autre
  await expect(explication).toBeEmpty();
  expect(erreurs).toEqual([]);
});

test('chaque partie se touche ou s’ouvre par son adresse, et dit si elle est relevée ou dessinée', async ({ page }) => {
  await ouvrir(page, '/fr/synapse/bouton/');
  await ouvrirCarte(page, 'bouton');
  await expect(page.getByText('Forme réelle, vue au microscope dans un cortex humain')).toBeVisible();
  await ouvrir(page, '/fr/synapse/vesicules/');
  await ouvrirCarte(page, 'vesicules');
  await expect(page.getByText('Dessin explicatif : taille, place et nombre')).toBeVisible();
  await page.getByText('En savoir plus').click();
  await expect(page.locator('details[open] .sources a').first()).toHaveAttribute('href', /^https:/);
  await ouvrir(page, '/fr/synapse/');
  await attendre3D(page);
  await page.waitForTimeout(300);
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  await page.mouse.click(width / 2, height * 0.72); // le bas de l'image : l'épine
  await expect(page).toHaveURL(/\/fr\/synapse\/epine\/$/);
});

for (const [langue, geste] of [['fr', 'Envoyer une impulsion'], ['ht', 'Voye yon enpilsyon'], ['en', 'Send an impulse']] as const) {
  test(`très petit téléphone couché, sans 3D, en ${langue} : ni les boutons ni le texte ne couvrent la fente`, async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', JSON.stringify({ image: 'texte', entreeVue: true })); });
    for (const [width, height] of [[667, 311], [667, 375], [641, 300], [736, 340]] as const) {
      await page.setViewportSize({ width, height });
      await ouvrir(page, `/${langue}/synapse/`);
      const image = Math.max(width / 1280, height / 800) * 800; // l'image couvre l'écran, calée en bas
      const [haut, milieu] = [height - image * (1 - 500 / 800), height - image * (1 - 540 / 800)]; // la fente, relevée au centre de l'image
      const boutons = await page.locator('.rang > *').evaluateAll((l) => l.map((e) => { const { left, right, top, bottom } = e.getBoundingClientRect(); return { left, right, top, bottom }; }));
      const barre = await page.locator('.echelles').boundingBox();
      if (!barre) throw new Error('Barre absente');
      expect(Math.min(...boutons.map(({ top }) => top)), `la fente se voit à ${width} × ${height}`).toBeGreaterThan(milieu + 18);
      expect(boutons.filter((b) => b.left < barre.x + barre.width && b.bottom > barre.y), 'rien ne touche la barre').toEqual([]);
      expect(Math.max(...boutons.map(({ right }) => right)), 'rien ne dépasse').toBeLessThanOrEqual(width);
      await page.getByRole('button', { name: geste }).click();
      const explication = page.locator('.explication');
      await expect.poll(async () => (await explication.textContent())?.length ?? 0, { timeout: 15_000 }).toBeGreaterThan(170); // le texte le plus long
      const texte = await explication.boundingBox();
      expect((texte?.y ?? 0) + (texte?.height ?? height), `le texte finit au-dessus de la fente à ${width} × ${height}`).toBeLessThanOrEqual(haut + 6);
      await page.locator('.rang .versMachine').click();
      const [poignee, noms] = [await page.locator('.miroir input').boundingBox(), page.locator('.miroir-nom')];
      await expect(noms).toHaveCount(2);
      for (const nom of await noms.all()) { const boite = await nom.boundingBox(); expect((boite?.y ?? 0) + (boite?.height ?? height), 'la poignée ne cache pas les deux noms').toBeLessThanOrEqual(poignee?.y ?? 0); }
    }
  });
}

test('téléphone couché, sans 3D : l’invitation au guide laisse voir la fente, puis laisse la place au texte', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', JSON.stringify({ image: 'texte' })); }); // première visite
  const invitation = page.locator('.invitation');
  for (const [width, height] of [[667, 311], [853, 325]] as const) {
    await page.setViewportSize({ width, height });
    await ouvrir(page, '/fr/synapse/');
    await expect(invitation).toBeVisible();
    const [boite, menu] = [await invitation.boundingBox(), await page.locator('.versMenu').boundingBox()];
    if (!boite || !menu) throw new Error('Invitation ou menu absent');
    const haut = height - Math.max(width / 1280, height / 800) * 800 * (1 - 500 / 800);
    expect(boite.y + boite.height, `la fente se voit à ${width} × ${height}`).toBeLessThanOrEqual(haut + 6);
    expect(boite.y, 'sous le menu').toBeGreaterThanOrEqual(menu.y + menu.height);
    await page.getByRole('button', { name: 'Envoyer une impulsion' }).click();
    await expect(page.locator('.explication')).not.toBeEmpty();
    await expect(invitation).toBeHidden();
  }
});

test('très petit téléphone couché, 3D en panne : le texte ne passe pas sur le message', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', JSON.stringify({ entreeVue: true })); });
  await page.route(/\.glb/, (route) => route.abort());
  await page.setViewportSize({ width: 667, height: 311 });
  await page.goto('/fr/synapse/');
  await expect(visite(page)).toHaveAttribute('data-phase', 'panne', { timeout: 40_000 });
  const message = page.locator('.entete [role="status"]');
  await expect(message).toContainText('La 3D n’a pas pu être chargée');
  await expect(message).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: 'Envoyer une impulsion' }).click();
  await expect(page.locator('.explication')).not.toBeEmpty();
  await expect(message).toHaveCSS('opacity', '0');
});

test('sans 3D, la synapse se lit entièrement et ne demande aucun modèle', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', JSON.stringify({ image: 'texte', entreeVue: true })); });
  const fichiers: string[] = [];
  page.on('request', (r) => { fichiers.push(r.url()); });
  await ouvrir(page, '/fr/synapse/');
  await expect(page.getByRole('heading', { name: 'Une synapse humaine' })).toBeVisible();
  await page.getByRole('button', { name: 'Liste des parties' }).click();
  await page.getByRole('link', { name: 'Fente synaptique' }).click();
  await expect(page).toHaveURL(/\/fr\/synapse\/fente\/$/);
  expect(fichiers.filter((f) => /\.glb/.test(f))).toEqual([]);
});

test('si la synapse ne se charge pas, la page le dit et permet de réessayer', async ({ page }) => {
  let demandes = 0;
  await page.route('**/synapse-*.glb', (r) => { demandes += 1; return r.abort(); });
  await page.goto('/fr/neurone/');
  await attendre3D(page);
  await expect.poll(() => demandes, { timeout: 20_000 }).toBe(3); // la préparation échoue en silence, après trois tentatives
  await expect(visite(page)).toHaveAttribute('data-phase', 'prete');
  await versEchelle(page, 'synapse');
  await expect(statut(page)).toHaveText(/n’a pas pu se charger/, { timeout: 15_000 });
  await expect(page).toHaveURL(/\/fr\/neurone\/$/);
  await page.unroute('**/synapse-*.glb');
  await versEchelle(page, 'synapse');
  await expect(statut(page)).toHaveText(FACE_A_LA_SYNAPSE, { timeout: 20_000 });
});

test('poids : la page de la synapse tient dans le budget', async ({ page }, projet) => {
  let octets = 0;
  page.on('response', (r) => { void r.request().sizes().then((t) => { octets += t.responseBodySize; }).catch(() => undefined); });
  await page.goto('/fr/synapse/');
  await attendre3D(page);
  await page.waitForLoadState('networkidle');
  const { triangles } = await infos(page);
  console.log(`${projet.project.name} : synapse ${(octets / 1e6).toFixed(2)} Mo transférés, ${triangles} triangles`);
  expect(octets).toBeLessThanOrEqual(projet.project.name === 'telephone' ? 3e6 : 6e6);
});

test('quand l’écran tourne, la synapse garde la même place à l’image', async ({ page }) => {
  await ouvrir(page, '/fr/synapse/');
  await attendre3D(page);
  const eloignement = async (): Promise<number> => (await infos(page)).eloignement;
  await expect.poll(eloignement).toBeCloseTo(1, 1);
  await page.setViewportSize({ width: 390, height: 830 });
  await expect.poll(eloignement).toBeCloseTo(1, 1);
  await page.setViewportSize({ width: 830, height: 390 });
  await expect.poll(eloignement).toBeCloseTo(1, 1);
});

// Avec la barre d'adresse, il reste 325 pixels de haut sur le Galaxy A16 couché.
test('téléphone couché, barre d’adresse visible : la fente reste loin au-dessus des boutons', async ({ page }) => {
  await page.setViewportSize({ width: 853, height: 325 });
  await ouvrir(page, '/fr/synapse/');
  await attendre3D(page);
  for (const [width, height] of [[853, 325], [800, 304], [915, 352], [667, 331], [667, 311]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(async () => Math.round((await page.locator('.toile').boundingBox())?.height ?? 0)).toBe(height);
    const boutons = await page.locator('.rang > *').evaluateAll((l) => l.map((e) => { const { top, right, height: haut } = e.getBoundingClientRect(); return { top, right, haut }; }));
    const echelle = await page.locator('.regle').boundingBox();
    if (!echelle) throw new Error('Échelle absente');
    expect(boutons[0]?.top, `la fente se voit à ${width} × ${height}`).toBeGreaterThan(await hauteurDeLaFente(page) + 30);
    const surLEchelle = boutons.filter(({ top, right, haut }) => right > echelle.x && top + haut > echelle.y);
    expect(surLEchelle, 'l’échelle reste lisible').toEqual([]);
    expect(Math.min(...boutons.map(({ haut }) => haut))).toBeGreaterThanOrEqual(44);
  }
  await page.setViewportSize({ width: 853, height: 325 });
  await page.getByRole('button', { name: 'Comparer à l’IA' }).click();
  await expect(page.getByRole('button', { name: 'Fermer la comparaison' })).toBeVisible();
  const premier = await page.locator('.rang > *').first().boundingBox();
  expect(premier?.y, 'la fente se voit aussi pendant la comparaison').toBeGreaterThan(await hauteurDeLaFente(page) + 30);
});

test('téléphone couché : les boutons laissent voir la fente, et rien ne passe sous la barre des trois vues', async ({ page }) => {
  await page.setViewportSize({ width: 780, height: 360 });
  await ouvrir(page, '/fr/synapse/');
  await attendre3D(page);
  const cadre = async (l: Locator): Promise<{ x: number; y: number; width: number; height: number }> => { const c = await l.boundingBox(); if (!c) throw new Error('Élément absent'); return c; };
  const geste = await cadre(page.getByRole('button', { name: 'Envoyer une impulsion' }));
  expect(await hauteurDeLaFente(page)).toBeLessThan(geste.y);
  expect((await cadre(page.getByRole('group', { name: /^Force de la synapse/ }))).y).toBeCloseTo(geste.y, 0);
  const [barre, outils, lieu] = [await cadre(page.locator('.echelles')), await cadre(page.locator('.outils')), await cadre(page.locator('.entete [role="status"]'))];
  expect(barre.x + barre.width).toBeLessThanOrEqual(outils.x);
  expect(lieu.y >= barre.y + barre.height || lieu.x + lieu.width <= barre.x).toBe(true);
});
