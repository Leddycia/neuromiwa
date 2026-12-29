import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { NAVIGATION } from '../../apps/web/src/textes/navigation';
import { attendre3D, lienEchelle, ouvrir, versEchelle, visite } from './outils';

const nav = NAVIGATION.fr;
const VUES = ['/fr/cerveau/', '/fr/cerveau/#miroir', '/fr/cerveau/hippocampe-gauche/', '/fr/cortex/', '/fr/neurone/', '/fr/neurone/axone/', '/fr/synapse/', '/fr/synapse/#miroir'];
const TEXTE = ['/fr/quiz/', '/fr/aide/', '/fr/plan/', '/fr/mentions-legales/', '/fr/confidentialite/', '/fr/cookies/', '/fr/accessibilite/'];

interface Commande { readonly nom: string; readonly vers: string | null; readonly marque: boolean }
// Ce qu'un visiteur voit et peut toucher : un nom, et l'adresse où il mène.
const commandes = (page: Page): Promise<readonly Commande[]> => page.evaluate(() => [...document.querySelectorAll('a[href], button, summary')]
  .filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 1)
  .map((e) => ({ nom: (e.getAttribute('aria-label') ?? e.textContent).trim(), vers: e.getAttribute('href'), marque: e.classList.contains('marque') })));
const enDouble = (valeurs: readonly string[]): readonly string[] => valeurs.filter((v, i) => valeurs.indexOf(v) !== i);

for (const chemin of ['/fr/', ...VUES, ...TEXTE]) {
  test(`depuis ${chemin}, chaque section est à un geste, sans bouton répété`, async ({ page }) => {
    const erreurs = await ouvrir(page, chemin);
    if (VUES.includes(chemin)) await attendre3D(page);
    const vues = await commandes(page);
    expect(enDouble(vues.map((c) => c.nom)), 'aucun nom de bouton deux fois').toEqual([]);
    expect(enDouble(vues.flatMap((c) => (c.vers && !c.marque ? [c.vers] : []))), 'aucune destination deux fois, hors logo').toEqual([]);
    const adresses = vues.map((c) => c.vers);
    for (const e of ['cerveau', 'cortex', 'neurone', 'synapse']) if (!chemin.includes(`/${e}/`)) expect(adresses, `${e} est joignable`).toContain(`/fr/${e}/`);
    if (chemin !== '/fr/') expect(adresses.filter((a) => a === '/fr/').length, 'l’accueil est joignable').toBeGreaterThan(0);
    if (chemin !== '/fr/aide/') expect(adresses, 'l’aide est joignable').toContain('/fr/aide/');
    if (chemin !== '/fr/quiz/') expect(adresses, 'le quiz est joignable').toContain('/fr/quiz/');
    expect(erreurs).toEqual([]);
  });
}

test('le fil d’Ariane dit où l’on est, et chaque étape y ramène', async ({ page }) => {
  await ouvrir(page, '/fr/cerveau/hippocampe-gauche/');
  await attendre3D(page);
  const fil = page.getByRole('navigation', { name: nav.fil });
  await expect(fil.getByRole('listitem')).toHaveText([nav.accueil, 'Cerveau', 'Hippocampe gauche']);
  await expect(fil.locator('[aria-current="page"]')).toHaveText('Hippocampe gauche');
  const hauteur = (await fil.boundingBox())?.height ?? 0;
  expect(hauteur, 'une seule ligne').toBeLessThan(40);
  await page.evaluate(() => { Object.assign(window, { memePage: true }); });
  await fil.getByRole('link', { name: 'Cerveau' }).click();
  await expect(page).toHaveURL(/\/fr\/cerveau\/$/);
  await expect(fil.getByRole('listitem')).toHaveText([nav.accueil, 'Cerveau']);
  expect(await page.evaluate(() => 'memePage' in window), 'la 3D n’est pas rechargée').toBe(true);
  await versEchelle(page, 'neurone');
  await expect(fil.getByRole('listitem')).toHaveText([nav.accueil, 'Neurone']);
  await fil.getByRole('link', { name: nav.accueil }).click();
  await expect(page).toHaveURL(/\/fr\/$/);
  await expect(page.getByRole('navigation', { name: nav.fil })).toHaveCount(0);
});

test('un nom très long reste sur une ligne et ne pousse rien hors de l’écran', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await ouvrir(page, '/fr/cerveau/ventricule-lateral-gauche/');
  await attendre3D(page);
  const boite = await page.locator('.fil').boundingBox();
  expect(boite && boite.height < 40 && boite.x + boite.width <= 320).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('les trois vues restent joignables quand une carte ou la liste est ouverte', async ({ page }, info) => {
  await ouvrir(page, '/fr/cerveau/hippocampe-gauche/');
  await attendre3D(page);
  if (info.project.name === 'telephone') await page.locator('.repere').first().click({ force: true });
  await expect(page.locator('.carte')).toBeVisible();
  await lienEchelle(page, 'synapse').click({ trial: true });
  await page.locator('.carte-fermer').click();
  await page.locator('.versStructures').click();
  await lienEchelle(page, 'neurone').click();
  await expect(page).toHaveURL(/\/fr\/neurone\/$/);
  await expect(page.locator('#liste')).toBeHidden();
});

for (const [width, height] of [[667, 375], [768, 1024]] as const) {
  test(`la liste des structures se lit jusqu’au bout, au-dessus des trois vues (${width} × ${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await ouvrir(page, '/fr/cerveau/');
    await attendre3D(page);
    await page.locator('.versStructures').click();
    const [liste, barre] = [await page.locator('#liste').boundingBox(), await page.locator('.echelles').boundingBox()];
    expect(liste && barre && liste.y + liste.height <= barre.y).toBe(true);
    await page.locator('#liste a').last().click({ trial: true });
  });
}

test('le plan du site mène à toutes les pages, et les pages légales ont le même pied', async ({ page, request }) => {
  await ouvrir(page, '/fr/plan/');
  const liens = await page.locator('main a, .bas a').evaluateAll((a) => a.map((e) => e.getAttribute('href') ?? ''));
  expect(liens.length).toBeGreaterThan(30);
  const etats = await Promise.all(liens.map(async (l) => [l, (await request.get(l)).status()] as const));
  expect(etats.filter(([, s]) => s !== 200)).toEqual([]);
  await page.locator('.bas').getByRole('link', { name: nav.pages['mentions-legales'] }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(nav.pages['mentions-legales']);
  await expect(page.locator('.bas [aria-current="page"]')).toHaveText(nav.pages['mentions-legales']);
});

test('pendant la visite, les pages légales sont dans les Réglages, et l’aide s’ouvre sans quitter la vue', async ({ page }) => {
  await ouvrir(page, '/fr/neurone/');
  await attendre3D(page);
  await page.locator('.versAide').click();
  const aide = page.getByRole('dialog', { name: nav.pages.aide });
  await expect(aide).toBeVisible();
  await expect(page).toHaveURL(/\/fr\/neurone\/$/);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(aide).toHaveCount(0);
  await expect(page.locator('.versAide')).toBeFocused();
  await page.locator('.outils button').click();
  await page.getByRole('dialog').getByRole('link', { name: nav.pages.confidentialite }).click();
  await expect(page).toHaveURL(/\/fr\/confidentialite\/$/);
});

test('la langue change sans quitter la page d’information', async ({ page }) => {
  await ouvrir(page, '/fr/cookies/');
  await page.locator('.outils button').click();
  await page.locator('.menu summary').click();
  await page.getByRole('link', { name: 'Kreyòl', exact: true }).click();
  await expect(page).toHaveURL(/\/ht\/cookies\/$/);
});

test('« Effacer mes réglages » vide vraiment ce que le site garde', async ({ page }) => {
  await page.goto('/fr/cookies/');
  await page.evaluate(() => { localStorage.setItem('neuromiwa.langue', 'fr'); });
  await page.getByRole('button', { name: nav.effacer.bouton }).click();
  await expect(page.locator('.effacer [role="status"]')).toHaveText(nav.effacer.fait);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  expect(await page.context().cookies(), 'aucun cookie, comme la page le dit').toEqual([]);
});

test('page introuvable : un titre clair, et toutes les sections à un geste', async ({ page }) => {
  await page.goto('/fr/rien/');
  await expect(page).toHaveTitle('Page introuvable | Neuromiwa');
  await expect(page.locator('body')).not.toContainText('404');
  const adresses = (await commandes(page)).map((c) => c.vers);
  for (const a of ['/fr/', '/fr/cerveau/', '/fr/cortex/', '/fr/neurone/', '/fr/synapse/', '/fr/plan/']) expect(adresses).toContain(a);
});

test('une panne imprévue s’explique simplement, et l’on peut repartir', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('repare')) Object.assign(window, { matchMedia: () => { throw new Error('panne simulée'); } }); });
  await page.goto('/ht/neurone/');
  await expect(page.getByRole('heading', { name: NAVIGATION.ht.erreur.titre })).toBeVisible();
  await expect(page.getByRole('link', { name: NAVIGATION.ht.accueil })).toHaveAttribute('href', '/ht/');
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.evaluate(() => { sessionStorage.setItem('repare', 'oui'); });
  await page.getByRole('button', { name: NAVIGATION.ht.erreur.reessayer }).click();
  await expect(visite(page)).toBeVisible();
});

test('sans script, on va partout quand même', async ({ browser, baseURL }) => {
  const contexte = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexte.newPage();
  await page.goto(`${baseURL ?? ''}/fr/cerveau/`);
  await lienEchelle(page, 'synapse').click();
  await expect(page).toHaveURL(/\/fr\/synapse\/$/);
  await page.locator('.outils').getByRole('link', { name: nav.pages.aide }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(nav.pages.aide);
  await page.locator('.bas').getByRole('link', { name: nav.pages.plan }).click();
  await page.locator('main').getByRole('link', { name: 'Axone' }).click();
  await expect(page).toHaveURL(/\/fr\/neurone\/axone\/$/);
  await contexte.close();
});

for (const moment of ['avant', 'cours'] as const) {
  test(`l’introduction ne retient personne : on part au neurone, puis on revient au cerveau (${moment})`, async ({ browser, baseURL }, info) => {
    const { viewport, isMobile, hasTouch } = info.project.use;
    const contexte = await browser.newContext({ baseURL, viewport, isMobile, hasTouch, storageState: { cookies: [], origins: [] } }); // un visiteur qui n'est jamais venu
    const page = await contexte.newPage();
    const erreurs = await ouvrir(page, '/fr/cerveau/');
    await attendre3D(page);
    await expect(visite(page)).toHaveAttribute('data-traversee', 'avant');
    if (moment === 'cours') { await page.getByRole('button', { name: 'Entrer', exact: true }).click(); await page.waitForTimeout(2500); }
    await versEchelle(page, 'neurone');
    await expect(page).toHaveURL(/\/fr\/neurone\/$/);
    await expect(page.getByRole('status').first()).toHaveText('Une cellule nerveuse, dans le cortex', { timeout: 30_000 });
    await expect(page.locator('.traversee')).toHaveCount(0);
    await versEchelle(page, 'cerveau');
    await expect(page.locator('.versStructures')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sortir du cerveau' })).toBeVisible({ timeout: 30_000 }); // en remontant du neurone, on arrive au cœur du cerveau
    expect(erreurs).toEqual([]);
    await contexte.close();
  });
}

test('changer de vue avec une structure choisie : le clavier arrive sur la visite, pas sur un bouton', async ({ page }) => {
  await ouvrir(page, '/fr/cerveau/hippocampe-gauche/');
  await attendre3D(page);
  const lien = page.locator('.echelles a[href="/fr/neurone/"]');
  await lien.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/fr\/neurone\/$/);
  await expect(page.locator('.commandes')).toBeFocused();
  await page.waitForTimeout(500);
  await expect(page.locator('.commandes'), 'il y reste').toBeFocused();
});

test('la barre des vues tient en entier sur les téléphones étroits, dans les trois langues', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', '{"image":"texte"}'); });
  for (const largeur of [320, 360, 384]) {
    await page.setViewportSize({ width: largeur, height: 660 });
    for (const [langue, vue] of [['fr', 'cortex'], ['fr', 'canaux'], ['ht', 'canaux'], ['en', 'canaux']] as const) {
      await page.goto(`/${langue}/${vue}/`);
      const deborde = await page.locator('.echelles').evaluate((barre) => {
        const { left, right } = barre.getBoundingClientRect();
        return [...barre.querySelectorAll('a, [aria-current]')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < left || b.right > right || e.scrollWidth > e.clientWidth; }).map((e) => e.textContent);
      });
      expect(deborde, `${langue}, ${vue}, ${largeur} pixels`).toEqual([]);
    }
  }
});
