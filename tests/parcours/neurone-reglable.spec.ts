import { expect, test, type Page } from '@playwright/test';
import { NAVIGATION } from '../../apps/web/src/textes/navigation';
import { TEXTES } from '../../apps/web/src/textes';
import { finDuDefilement, ouvrir, ouvrirDuMenu } from './outils';

const [nav, t] = [NAVIGATION.fr, TEXTES.fr.reglable];
const ADRESSE = '/fr/neurone-reglable/';
const constat = (page: Page): ReturnType<Page['locator']> => page.locator('.reglable-constat');
const trace = (page: Page): Promise<string | null> => page.locator('.reglable-dessin .tension').getAttribute('d');

test('le menu mène au neurone à régler, et chaque essai montre ce qu’il annonce', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/quiz/');
  await ouvrirDuMenu(page, nav.pages['neurone-reglable']);
  await expect(page).toHaveURL(new RegExp(`${ADRESSE}$`));
  await expect(page.getByRole('radio', { name: t.essais.long })).toBeChecked();
  await expect(constat(page)).toContainText('4 impulsions partent, environ une toutes les 15');
  const attendus = [[t.essais.faible, t.constats.faible], [t.essais.bref, t.constats.une], [t.essais.sodium, t.constats.bloque], [t.essais.potassium, t.constats.seul]] as const;
  for (const [essai, phrase] of attendus) {
    const avant = await trace(page);
    await page.getByRole('radio', { name: essai }).check();
    await expect(constat(page)).toContainText(phrase);
    expect(await trace(page), 'la courbe change').not.toBe(avant);
    await finDuDefilement(page);
    await expect(page.locator('.reglable-dessin'), 'la courbe se voit en entier').toBeInViewport({ ratio: 1 });
  }
  expect(erreurs).toEqual([]);
});

test('les curseurs se règlent au clavier, et aucun essai ne reste choisi', async ({ page }) => {
  await ouvrir(page, ADRESSE);
  const courant = page.getByRole('slider', { name: t.noms.courant });
  await courant.focus();
  await page.keyboard.press('Home');
  await expect(constat(page)).toContainText(t.constats.repos);
  await expect(courant).toHaveAttribute('aria-valuetext', '0\u00a0µA/cm²');
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  await page.keyboard.press('End');
  await expect(constat(page)).toContainText('impulsions partent');
  await page.getByRole('slider', { name: t.noms.sodium }).focus();
  await page.keyboard.press('Home');
  await expect(constat(page)).toContainText(t.constats.bloque);
});

test('la courbe se lit sous le doigt ou la souris', async ({ page }) => {
  await ouvrir(page, ADRESSE);
  const [dessin, lecture] = [page.locator('.reglable-dessin'), page.locator('.reglable-lecture')];
  await expect(lecture).toHaveText(t.lire);
  await dessin.scrollIntoViewIfNeeded();
  const cadre = await dessin.boundingBox();
  if (!cadre) throw new Error('dessin absent');
  await page.mouse.move(cadre.x + 2, cadre.y + 60);
  await expect(lecture).toHaveText(/^À [01]\u00a0ms\u00a0: −65\u00a0mV$/);
  await expect(page.locator('.reglable-dessin circle')).toHaveCount(1);
  await page.mouse.move(cadre.x + cadre.width / 2, cadre.y + 60);
  await expect(lecture).toHaveText(/^À (49|50|51)\u00a0ms/);
});

test('la courbe se lit aussi au clavier, et la valeur est annoncée', async ({ page }) => {
  await ouvrir(page, ADRESSE);
  const curseur = page.getByRole('slider', { name: t.curseur });
  await curseur.focus();
  await page.keyboard.press('End');
  await expect(page.locator('.reglable-lecture')).toHaveText(/^À 100\u00a0ms\u00a0: −\d+\u00a0mV$/);
  await expect(curseur).toHaveAttribute('aria-valuetext', /^À 100\u00a0ms/);
  await expect(page.locator('.reglable-dessin circle')).toHaveCount(1);
});

test('au clavier, l’essai choisi reste à l’écran', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 480 });
  await ouvrir(page, ADRESSE);
  await page.getByRole('radio', { name: t.essais.long }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(constat(page)).toContainText(t.constats.une);
  await expect(page.getByRole('radio', { name: t.essais.bref })).toBeInViewport();
});

test('les curseurs et la courbe tiennent ensemble dans l’écran', async ({ page }) => {
  await ouvrir(page, ADRESSE);
  for (const partie of ['.reglable-dessin', '.reglable-curseurs']) await expect(page.locator(partie)).toBeVisible();
  const hauteur = await page.evaluate(() => {
    const [haut, bas] = [document.querySelector('.reglable-dessin'), document.querySelector('.reglable-curseurs')].map((e) => e?.getBoundingClientRect());
    return (bas?.bottom ?? 0) - (haut?.top ?? 0);
  });
  expect(hauteur).toBeGreaterThan(200);
  expect(hauteur).toBeLessThan((page.viewportSize()?.height ?? 0) - 72); // sans la barre des vues, en bas sur téléphone
});

test('sans script, la courbe de départ, le constat et les explications restent', async ({ browser, baseURL }) => {
  const contexte = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexte.newPage();
  await page.goto(`${baseURL ?? ''}/ht/neurone-reglable/`);
  await expect(page.locator('.reglable-dessin .tension')).toHaveAttribute('d', /^M0\.00 /);
  await expect(constat(page)).toContainText('4 enpilsyon pati');
  await expect(page.getByRole('slider')).toHaveCount(0);
  await expect(page.getByText(TEXTES.ht.reglable.consigne)).toBeHidden();
  await expect(page.locator('main').getByRole('link', { name: /Hodgkin/ })).toHaveAttribute('href', /^https:/);
  await contexte.close();
});

test('avec des animations réduites, la courbe paraît d’un coup', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, ADRESSE);
  expect(await page.locator('.reglable-dessin .tension').evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
});
