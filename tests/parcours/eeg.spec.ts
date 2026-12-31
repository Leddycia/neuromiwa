import { expect, test, type Page } from '@playwright/test';
import { NAVIGATION } from '../../apps/web/src/textes/navigation';
import { TEXTES } from '../../apps/web/src/textes';
import { finDuDefilement, ouvrir, ouvrirDuMenu } from './outils';

const [nav, t] = [NAVIGATION.fr, TEXTES.fr.eeg];
const ADRESSE = '/fr/eeg/';
const constat = (page: Page): ReturnType<Page['locator']> => page.locator('.reglable-constat');
const trace = (page: Page): Promise<string | null> => page.locator('.reglable-dessin .tension').getAttribute('d');

test('le menu mène à l’EEG, et chaque choix change la courbe et la phrase', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/quiz/');
  await ouvrirDuMenu(page, nav.pages.eeg);
  await expect(page).toHaveURL(new RegExp(`${ADRESSE}$`));
  await expect(page.getByRole('radio', { name: t.etats.fermes })).toBeChecked();
  await expect(page.getByRole('radio', { name: t.filtres.toutes })).toBeChecked();
  for (const choix of [t.filtres.alpha, t.filtres.gamma, t.filtres.delta, t.etats.ouverts, t.filtres.toutes]) {
    const avant = await trace(page);
    await page.getByRole('radio', { name: choix, exact: true }).check();
    await expect(page.getByRole('radio', { name: choix, exact: true })).toBeChecked();
    expect(await trace(page), 'la courbe change').not.toBe(avant);
    await finDuDefilement(page);
    await expect(page.locator('.reglable-dessin'), 'la courbe se voit en entier').toBeInViewport({ ratio: 1 });
  }
  await page.getByRole('radio', { name: t.filtres.alpha }).check();
  await expect(constat(page)).toHaveText('Alpha, de 8 à 12\u00a0Hz\u00a0: 14,5\u00a0µV yeux fermés, 2,8\u00a0µV yeux ouverts.');
  await expect(page.locator('.eeg-forces [data-choisi="true"]')).toContainText(t.filtres.alpha);
  expect(erreurs).toEqual([]);
});

test('la force des ondes se lit pour les deux enregistrements, sans regarder les barres', async ({ page }) => {
  await ouvrir(page, ADRESSE);
  const lignes = page.locator('.eeg-forces li');
  await expect(lignes).toHaveCount(5);
  await expect(lignes.nth(2)).toHaveText(/Alpha.*8 à 12\u00a0Hz.*Yeux fermés\u00a0: 14,5.*Yeux ouverts\u00a0: 2,8/);
  const largeurs = await page.locator('.eeg-barre rect').evaluateAll((barres) => barres.map((b) => b.getBoundingClientRect().width));
  expect(Math.min(...largeurs)).toBeGreaterThan(2);
  const [deltaFermes = 0, deltaOuverts = 0, , , alphaFermes = 0, alphaOuverts = 0] = largeurs;
  expect(alphaFermes / alphaOuverts, 'alpha est environ 5 fois plus forte yeux fermés').toBeCloseTo(14.5 / 2.8, 0);
  expect(deltaOuverts, 'delta est plus forte yeux ouverts').toBeGreaterThan(deltaFermes);
});

test('le passage montré se déplace au clavier, jusqu’à la fin', async ({ page }) => {
  await ouvrir(page, ADRESSE);
  const [curseur, avant] = [page.getByRole('slider', { name: t.moment }), await trace(page)];
  await curseur.focus();
  await page.keyboard.press('End');
  await expect(curseur).toHaveAttribute('aria-valuetext', 'de 60 à 64\u00a0s');
  await expect(page.locator('.eeg-temps')).toContainText('64\u00a0s');
  expect(await trace(page)).not.toBe(avant);
});

test('la courbe se lit à la souris et au clavier', async ({ page }) => {
  await ouvrir(page, ADRESSE);
  const [dessin, lecture] = [page.locator('.reglable-dessin'), page.locator('.reglable-lecture')];
  await expect(lecture).toHaveText(t.lire);
  await dessin.scrollIntoViewIfNeeded();
  const cadre = await dessin.boundingBox();
  if (!cadre) throw new Error('dessin absent');
  await page.mouse.move(cadre.x + cadre.width / 2, cadre.y + 60);
  await expect(lecture).toHaveText(/^À (1,9|2,0|2,1)\u00a0s\u00a0: −?\d+\u00a0µV$/);
  await expect(page.locator('.reglable-dessin circle')).toHaveCount(1);
  const curseur = page.getByRole('slider', { name: t.curseur });
  await curseur.focus();
  await page.keyboard.press('End');
  await expect(curseur).toHaveAttribute('aria-valuetext', 'À 4,0\u00a0s\u00a0: 27\u00a0µV');
});

test('sans script, l’enregistrement, la force des ondes et les explications restent', async ({ browser, baseURL }) => {
  const contexte = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexte.newPage();
  await page.goto(`${baseURL ?? ''}/ht/eeg/`);
  await expect(page.locator('.reglable-dessin .tension')).toHaveAttribute('d', /^M0\.00 /);
  await expect(page.locator('.eeg-forces li')).toHaveCount(5);
  await expect(page.getByRole('slider')).toHaveCount(0);
  await expect(page.getByRole('radio')).toHaveCount(0);
  await expect(page.getByText(TEXTES.ht.eeg.consigne)).toBeHidden();
  await expect(constat(page), 'on sait quel enregistrement est dessiné').toContainText(TEXTES.ht.eeg.etats.fermes);
  await expect(page.locator('main').getByRole('link', { name: /Getzmann/ })).toHaveAttribute('href', /^https:/);
  await contexte.close();
});

test('avec des animations réduites, la courbe paraît d’un coup', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, ADRESSE);
  expect(await page.locator('.reglable-dessin .tension').evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
});
