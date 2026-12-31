import { expect, test, type Page } from '@playwright/test';
import { NAVIGATION } from '../../apps/web/src/textes/navigation';
import { TEXTES } from '../../apps/web/src/textes';
import { finDuDefilement, ouvrir, ouvrirDuMenu } from './outils';

const [nav, t] = [NAVIGATION.fr, TEXTES.fr.entrainer];
const ADRESSE = '/fr/entrainer-ia/';
const constat = (page: Page): ReturnType<Page['locator']> => page.locator('.reglable-constat');
const lecon = (page: Page, texte: string): ReturnType<Page['locator']> => constat(page).getByText(texte);
const annonce = (page: Page): ReturnType<Page['locator']> => page.locator('.entrainer > [role="status"]');
const frontiere = (page: Page): Promise<string | null> => page.locator('.frontiere').getAttribute('d');
const fini = (page: Page): Promise<void> => expect(constat(page)).toHaveAttribute('data-en-route', 'false', { timeout: 15_000 });
// La page arrive avec l'IA déjà entraînée, puis l'entraînement se joue : on attend son début, et sa fin.
async function ouvrirEntrainee(page: Page): Promise<void> {
  await ouvrir(page, ADRESSE);
  await expect(constat(page)).toHaveAttribute('data-en-route', 'true');
  await fini(page);
}
const poids = (page: Page): Promise<readonly string[]> => page.locator('.entrainer-poids td:last-child').allTextContents();
const curseur = (page: Page, nom: string): ReturnType<Page['getByRole']> => page.getByRole('slider', { name: nom });

test('le menu mène à la page, et l’IA s’entraîne sous les yeux du visiteur', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/quiz/');
  await ouvrirDuMenu(page, nav.pages['entrainer-ia']);
  await expect(page).toHaveURL(new RegExp(`${ADRESSE}$`));
  await expect(constat(page)).toHaveAttribute('data-en-route', 'true');
  const [avant, erreurAvant] = [await frontiere(page), Number(await page.locator('.reglable-dessin circle').getAttribute('cy').then((v) => v?.replace('%', '')))];
  await fini(page);
  await expect(constat(page)).toContainText('Après 200 corrections, l’IA répond juste pour 12 exemples sur 12 et pour 98 nouvelles mangues sur 100.');
  expect(await frontiere(page), 'la limite a bougé').not.toBe(avant);
  expect(Number((await page.locator('.reglable-dessin circle').getAttribute('cy'))?.replace('%', '')), 'l’erreur a baissé').toBeGreaterThan(erreurAvant);
  expect(erreurs).toEqual([]);
});

test('chaque jeu d’exemples donne ce que la page annonce', async ({ page }) => {
  await ouvrir(page, ADRESSE);
  for (const [jeu, phrase] of [['deux', '2 exemples sur 2 et pour 62 nouvelles'], ['faux', '9 exemples sur 12 et pour 59 nouvelles'], ['justes', '12 exemples sur 12 et pour 98 nouvelles']] as const) {
    await page.getByRole('radio', { name: t.jeux[jeu], exact: true }).check();
    await expect(constat(page)).toContainText(phrase, { timeout: 15_000 });
    await fini(page);
    await expect(lecon(page, t.lecons[jeu])).toBeVisible();
    await finDuDefilement(page);
    await expect(page.locator('.mangues-plan'), 'le dessin se voit en entier').toBeInViewport({ ratio: 1 });
  }
});

// 853 × 325 : le Galaxy A16 couché, barre d'adresse visible.
for (const langue of ['fr', 'ht', 'en'] as const) {
  test(`téléphone couché, en ${langue} : après un choix, le résultat, le dessin et la courbe se voient ensemble`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // la même mise en page, sans attendre quinze entraînements
    for (const [width, height] of [[853, 325], [800, 304], [740, 360], [667, 331], [667, 311]] as const) {
      await page.setViewportSize({ width, height });
      await ouvrir(page, `/${langue}/entrainer-ia/`);
      await fini(page);
      for (const jeu of ['faux', 'deux', 'justes'] as const) {
        await page.getByRole('radio', { name: TEXTES[langue].entrainer.jeux[jeu], exact: true }).check();
        await fini(page);
        await finDuDefilement(page);
        const caches = await page.evaluate(() => {
          const barre = document.querySelector('.echelles')?.getBoundingClientRect().top ?? 0;
          const bas = barre > innerHeight / 2 ? barre : innerHeight; // sur un petit téléphone, la barre des vues est en bas
          return ['.reglable-constat b', '.reglable-constat span', '.mangues-plan', '.reglable-tension'].filter((partie) => {
            const place = document.querySelector(partie)?.getBoundingClientRect();
            return !place || place.top < -1 || place.bottom > bas + 1;
          });
        });
        expect.soft(caches, `${jeu}, ${width} × ${height}`).toEqual([]);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne dépasse').toBe(true);
    }
  });
}

test('choisir un jeu montre d’abord le départ, jamais le résultat un instant', async ({ page }) => {
  await ouvrirEntrainee(page);
  const premiere = await page.evaluate(() => {
    document.querySelectorAll<HTMLInputElement>('.entrainer input[type="radio"]')[1]?.click();
    return new Promise<string>((voir) => { requestAnimationFrame(() => { voir(document.querySelector('.reglable-constat')?.textContent ?? ''); }); });
  });
  expect(premiere).toContain('Avant l’entraînement');
});

test('« Entraîner l’IA » recommence depuis le départ, sans rien faire bouger sur la page', async ({ page }) => {
  await ouvrirEntrainee(page);
  const apres = await poids(page);
  // À chaque image, la place du dessin et celle de la courbe : il ne doit y en avoir qu'une.
  await page.evaluate(() => {
    const places = new Set<string>();
    const relever = (): void => {
      places.add(['.mangues-plan', '.reglable-tension', '.entrainer-poids'].map((s) => Math.round((document.querySelector(s)?.getBoundingClientRect().top ?? 0) + scrollY)).join(' '));
      document.body.dataset['places'] = [...places].join(' | ');
      requestAnimationFrame(relever);
    };
    relever();
  });
  await page.getByRole('button', { name: t.lancer }).click();
  await expect(constat(page)).toHaveAttribute('data-en-route', 'true');
  expect(await poids(page)).not.toEqual(apres);
  await expect(annonce(page), 'rien n’est annoncé pendant l’entraînement').toBeEmpty();
  await expect(lecon(page, t.lecons.justes)).toBeHidden();
  await fini(page);
  expect(await poids(page)).toEqual(apres);
  await expect(lecon(page, t.lecons.justes)).toBeVisible();
  await expect(annonce(page)).toHaveText(/^Après 200 corrections, .* sur 100\. Personne/);
  expect(await page.evaluate(() => document.body.dataset['places'])).toMatch(/^\d+ \d+ \d+$/);
});

test('au clavier, la courbe ramène à n’importe quelle correction', async ({ page }) => {
  await ouvrirEntrainee(page);
  await curseur(page, t.curseur).focus();
  await page.keyboard.press('Home');
  await expect(constat(page)).toContainText('Avant l’entraînement, l’IA répond juste pour 4 exemples sur 12 et pour 25 nouvelles mangues sur 100.');
  expect(await poids(page)).toEqual(['−1,00', '−2,00', '1,00']);
  await page.keyboard.press('ArrowRight');
  await expect(constat(page)).toContainText('Après 1 correction,');
  await expect(curseur(page, t.curseur)).toHaveAttribute('aria-valuetext', /^Correction 1\u00a0: erreur de 0,\d\d$/);
  await page.keyboard.press('End');
  await expect(lecon(page, t.lecons.justes)).toBeVisible();
});

test('une mangue touchée sur le dessin reçoit une réponse, puis sert d’exemple', async ({ page }) => {
  await ouvrirEntrainee(page);
  const dessin = page.locator('.mangues-plan');
  await dessin.scrollIntoViewIfNeeded();
  const cadre = await dessin.boundingBox();
  if (!cadre) throw new Error('dessin absent');
  await dessin.click({ position: { x: cadre.width * 0.9, y: cadre.height * 0.1 } }); // orange et souple
  await expect(page.locator('.entrainer-reponse')).toHaveText(/^Réponse de l’IA\u00a0: mûre, à 9\d\u00a0%\.$/);
  await expect(curseur(page, t.curseurs.couleur)).toHaveValue('0.9');
  await expect(curseur(page, t.curseurs.souplesse)).toHaveValue('0.9');
  await dessin.click({ position: { x: cadre.width * 0.1, y: cadre.height * 0.9 } }); // verte et dure
  await expect(page.locator('.entrainer-reponse')).toHaveText(/pas mûre, à 9\d\u00a0%\.$/);
  await page.getByRole('button', { name: t.ajouter.mure }).click();
  await expect(page.locator('.mangues .mure')).toHaveCount(6);
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  await fini(page);
  await expect(constat(page)).toContainText('sur 13 ');
  await expect(lecon(page, t.lecons.siens)).toBeVisible();
  await page.getByRole('radio', { name: t.jeux.justes, exact: true }).check(); // un jeu choisi efface les ajouts
  await expect(page.locator('.mangues :is(.mure, .verte)')).toHaveCount(12);
});

test('au clavier aussi, on ajoute un exemple ; au maximum, les boutons s’arrêtent', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, ADRESSE);
  await curseur(page, t.curseurs.couleur).focus();
  await page.keyboard.press('Home');
  await expect(curseur(page, t.curseurs.couleur)).toHaveAttribute('aria-valuetext', '0,00');
  const bouton = page.getByRole('button', { name: t.ajouter.verte });
  await bouton.focus();
  for (let i = 12; i < 40; i += 1) { await page.keyboard.press('Enter'); await expect(constat(page)).toContainText(`sur ${i + 1} `); }
  await expect(bouton).toBeDisabled();
  await expect(bouton, 'le clavier ne perd pas sa place').toBeFocused();
  await page.keyboard.press('Enter');
  await expect(constat(page)).toContainText('sur 40 ');
  await expect(page.getByText('40 exemples, c’est le maximum.')).toBeVisible();
});

test('avec des animations réduites, le résultat paraît d’un coup', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, ADRESSE);
  await page.getByRole('radio', { name: t.jeux.deux, exact: true }).check();
  expect(await constat(page).getAttribute('data-en-route')).toBe('false');
  await expect(constat(page)).toContainText('Après 200 corrections');
});

test('sur téléphone, le dessin et l’erreur tiennent ensemble dans l’écran', async ({ page }) => {
  await ouvrir(page, ADRESSE);
  const hauteur = await page.locator('.entrainer-vues').evaluate((e) => e.getBoundingClientRect().height);
  expect(hauteur).toBeGreaterThan(250);
  expect(hauteur).toBeLessThan((page.viewportSize()?.height ?? 0) - 72); // sans la barre des vues, en bas sur téléphone
});

test('sans script, l’IA entraînée, ses poids et les explications restent', async ({ browser, baseURL }) => {
  const contexte = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexte.newPage();
  await page.goto(`${baseURL ?? ''}/ht/entrainer-ia/`);
  await expect(constat(page)).toContainText('Apre 200 koreksyon');
  await expect(page.locator('.mangues :is(.mure, .verte)')).toHaveCount(12);
  await expect(page.locator('.entrainer-poids')).toBeVisible();
  await expect(page.locator('main').getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('slider')).toHaveCount(0);
  await expect(page.locator('main').getByRole('link', { name: /Lillicrap/ })).toHaveAttribute('href', /^https:/);
  await contexte.close();
});
