import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import type { FicheQuestion } from '../../packages/content/src/quiz';
import { LANGUES } from '../../packages/content/src/langues';
import { TEXTES } from '../../apps/web/src/textes';
import { NAVIGATION } from '../../apps/web/src/textes/navigation';
import { attendre3D, ouvrir, ouvrirCarte, ouvrirDuMenu, visite } from './outils';

const [nav, t] = [NAVIGATION.fr, TEXTES.fr.quiz];
const fiches = JSON.parse(readFileSync('packages/content/quiz/quiz.json', 'utf8')) as readonly FicheQuestion[];
const questions = fiches.map(({ id, juste, textes }) => ({ id, juste, ...textes.fr }));
const laQuestion = (id: string): (typeof questions)[number] => {
  const q = questions.find((x) => x.id === id);
  if (!q) throw new Error(`Question inconnue : ${id}`);
  return q;
};
const reponses = (page: Page): ReturnType<Page['locator']> => page.locator('.quiz-choix button');
const vue = (page: Page, nom: string): ReturnType<Page['locator']> => page.locator('.quiz-vues button', { hasText: nom });
const sansFaute = async (page: Page): Promise<void> => { expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()).violations.map((v) => v.id)).toEqual([]); };
// Le mode texte : ces essais regardent le quiz, pas la 3D.
const sans3D = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    const garde = JSON.parse(localStorage.getItem('neuromiwa.preferences') ?? '{}') as object;
    localStorage.setItem('neuromiwa.preferences', JSON.stringify({ ...garde, image: 'texte' }));
  });
};

test('une réponse est corrigée et expliquée, au clavier comme au doigt, et la progression reste', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/quiz/');
  const [premiere, deuxieme] = [laQuestion('hippocampe'), laQuestion('odorat')];
  await expect(page.locator('.quiz h2')).toHaveText(premiere.question);
  await sansFaute(page);
  await reponses(page).nth((premiere.juste + 1) % 3).click(); // une réponse fausse d'abord
  await expect(page.locator('.quiz-reponse')).toContainText(premiere.choix[premiere.juste] ?? '');
  await expect(page.locator('.quiz-reponse')).toContainText(premiere.explication);
  await expect(reponses(page).nth(premiere.juste)).toHaveAttribute('data-etat', 'juste');
  await reponses(page).nth(premiere.juste).click({ force: true }); // trop tard : la réponse est donnée
  await expect(vue(page, 'Cerveau')).toContainText('0/3');
  await sansFaute(page);
  await page.getByRole('button', { name: t.suivante }).press('Enter');
  await expect(page.locator('.quiz h2')).toHaveText(deuxieme.question);
  await expect(page.locator('.quiz h2'), 'le clavier arrive sur la nouvelle question').toBeFocused();
  await reponses(page).nth(deuxieme.juste).press('Enter');
  await expect(page.locator('.quiz-reponse')).toContainText(t.juste);
  await expect(vue(page, 'Cerveau')).toContainText('1/3');
  await page.reload();
  await expect(vue(page, 'Cerveau'), 'la progression est gardée').toContainText('1/3');
  await expect(page.locator('.quiz h2'), 'la question manquée revient').toHaveText(premiere.question);
  await page.goto('/fr/cookies/');
  await page.getByRole('button', { name: nav.effacer.bouton }).click();
  await page.goto('/fr/quiz/');
  await expect(vue(page, 'Cerveau'), 'effacée avec les réglages').toContainText('0/3');
  expect(erreurs).toEqual([]);
});

test('on fait le tour des cinq vues, puis on recommence', async ({ page }) => {
  await sans3D(page);
  await ouvrir(page, '/fr/quiz/');
  for (const [i, q] of questions.entries()) {
    await expect(page.locator('.quiz h2')).toHaveText(q.question);
    await reponses(page).nth(q.juste).click();
    if (i < questions.length - 1) await page.locator('.quiz-suite .principal').click();
  }
  await expect(page.locator('.quiz-reponse')).toContainText(t.fini);
  await expect(page.locator('.quiz-total')).toHaveText(t.total.replace('{n}', '15').replace('{total}', '15'));
  await page.getByRole('button', { name: t.recommencer }).click();
  await expect(page.locator('.quiz-total')).toHaveText(t.total.replace('{n}', '0').replace('{total}', '15'));
  await expect(page.locator('.quiz h2')).toHaveText(questions[0]?.question ?? '');
});

test('dans la visite, le quiz s’ouvre sur la vue affichée, puis montre où lire la réponse, sans recharger', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/neurone/');
  await attendre3D(page);
  await page.evaluate(() => { Object.assign(window, { memePage: true }); });
  await ouvrirDuMenu(page, 'Quiz');
  const panneau = page.getByRole('dialog', { name: nav.pages.quiz });
  await expect(panneau.locator('h3')).toHaveText(laQuestion('seuil').question);
  await reponses(page).nth(laQuestion('seuil').juste).click();
  await sansFaute(page);
  await page.getByRole('link', { name: t.voir }).click(); // la même vue
  await expect(panneau).toHaveCount(0);
  await expect(page).toHaveURL(/\/fr\/neurone\/corps-cellulaire\/$/);
  await expect(page.locator('.carte h2')).toHaveText('Corps cellulaire'); // demandée d'un geste : elle s'ouvre aussi sur téléphone
  await expect(page.locator('.carte h2')).toBeFocused();
  await ouvrirDuMenu(page, 'Quiz');
  await vue(page, 'Synapse').click();
  await reponses(page).nth(0).click();
  await page.getByRole('link', { name: t.voir }).click(); // une autre vue
  await expect(page).toHaveURL(/\/fr\/synapse\/fente\/$/);
  await expect(page.locator('.carte h2')).toHaveText('Fente synaptique');
  await expect(visite(page)).toHaveAttribute('data-scene', 'synapse');
  await page.goBack();
  await expect(page).toHaveURL(/\/fr\/neurone\/corps-cellulaire\/$/);
  await ouvrirDuMenu(page, 'Quiz');
  await page.keyboard.press('Escape');
  await expect(panneau).toHaveCount(0);
  await expect(page.locator('.versMenu')).toBeFocused();
  await expect(page, 'Échap ne ferme que le quiz').toHaveURL(/\/fr\/neurone\/corps-cellulaire\/$/);
  expect(await page.evaluate(() => 'memePage' in window)).toBe(true);
  expect(erreurs).toEqual([]);
});

test('une question sur l’IA mène à la bonne comparaison, depuis la page comme depuis la visite', async ({ page }) => {
  await sans3D(page);
  await ouvrir(page, '/fr/quiz/');
  for (const id of ['hippocampe', 'odorat']) { await reponses(page).nth(laQuestion(id).juste).click(); await page.getByRole('button', { name: t.suivante }).click(); }
  await reponses(page).nth(0).click();
  await page.getByRole('link', { name: t.voir }).click();
  await expect(page).toHaveURL(/\/fr\/cerveau\/#miroir-attention$/);
  await expect(visite(page)).toHaveAttribute('data-miroir', 'true');
  if (await visite(page).getAttribute('data-ecran') === 'large') await expect(page.locator('.comparaison h2')).toContainText('Attention');
  await page.getByRole('button', { name: TEXTES.fr.boutons.fermerMiroir }).click();
  await expect(page).toHaveURL(/\/fr\/cerveau\/$/);
  await ouvrirDuMenu(page, 'Quiz');
  await reponses(page).nth(0).click();
  await page.getByRole('link', { name: t.voir }).click();
  await expect(page.locator('.comparaison h2')).toContainText('Attention');
});

test('l’en-tête garde sa place, dans les trois langues et sur les petits écrans', async ({ page }) => {
  await sans3D(page);
  for (const [width, height] of [[320, 568], [360, 740], [740, 360], [832, 384], [915, 412], [1024, 700]] as const) {
    await page.setViewportSize({ width, height });
    for (const langue of LANGUES) {
      await page.goto(`/${langue}/cerveau/hippocampe-gauche/`); // avec un chemin affiché
      await expect(visite(page)).toHaveAttribute('data-ecran', /etroit|large/);
      const { croisements, largeur, petits } = await page.evaluate(() => {
        const outils = [...document.querySelectorAll<HTMLElement>('.outils > *')].filter((e) => e.offsetWidth > 0).map((e) => e.getBoundingClientRect());
        const autres = ['.marque', '.echelles ul', '.fil li:last-child'].flatMap((s) => { const b = document.querySelector(s)?.getBoundingClientRect(); return b ? [{ s, b }] : []; });
        return {
          croisements: autres.filter(({ b }) => outils.some((o) => o.left < b.right + 4 && b.left < o.right && o.top < b.bottom && b.top < o.bottom)).map(({ s }) => s),
          petits: outils.filter((o) => o.width < 44 || o.height < 44).length,
          largeur: document.documentElement.scrollWidth,
        };
      });
      expect({ croisements, petits }, `${width} px, ${langue}`).toEqual({ croisements: [], petits: 0 });
      expect(largeur).toBeLessThanOrEqual(width);
    }
  }
});

test('sur un petit téléphone, l’explication et la suite sont à l’écran dès la réponse', async ({ page }) => {
  await sans3D(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await ouvrir(page, '/en/neurone/');
  await ouvrirDuMenu(page, 'Quiz');
  await reponses(page).nth(0).click();
  await expect(page.locator('.quiz-suite')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => { const c = document.querySelector('.panneau[open] .panneau-corps'); return c ? c.scrollWidth - c.clientWidth : -1; }), 'rien ne dépasse en largeur').toBe(0);
});

test('sans script, chaque question se lit et sa réponse se déplie', async ({ browser, baseURL }) => {
  const contexte = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexte.newPage();
  await page.goto(`${baseURL ?? ''}/ht/quiz/`);
  await expect(page.locator('.quiz')).toBeHidden();
  await expect(page.locator('main summary')).toHaveCount(15);
  await page.locator('main summary').first().click();
  await expect(page.locator('main details').first()).toContainText(fiches[0]?.textes.ht.explication ?? '');
  await page.locator('main details').first().getByRole('link').click();
  await expect(page).toHaveURL(/\/ht\/cerveau\/hippocampe-gauche\/$/);
  await contexte.close();
});

test('sur téléphone, une adresse de comparaison attend l’icône', async ({ page }, infos) => {
  test.skip(infos.project.name !== 'telephone', 'règle du téléphone');
  await ouvrir(page, '/fr/cerveau/#miroir-attention');
  await attendre3D(page);
  await ouvrirCarte(page, 'attention');
  await expect(page.locator('.comparaison h2')).toContainText('Attention');
});
