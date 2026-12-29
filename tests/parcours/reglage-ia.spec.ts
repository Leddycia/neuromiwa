// Du côté de l'IA, le visiteur règle un neurone artificiel : trois entrées, trois poids, et le résultat du calcul.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { attendre3D, ouvrir, versEchelle, visite } from './outils';

const carte = (page: Page): Locator => page.getByRole('region', { name: 'Régler le neurone artificiel' });
const bouton = (page: Page): Locator => page.getByRole('button', { name: 'Régler l’IA' });
const curseur = (page: Page, name: string): Locator => carte(page).getByRole('slider', { name });
const calcul = (page: Page): Locator => carte(page).locator('.reglage-ia-calcul');
const dedans = async (page: Page, element: Locator): Promise<boolean> => {
  const [e, c] = [await element.boundingBox(), await carte(page).boundingBox()];
  return Boolean(e && c && e.y >= c.y && e.y + e.height <= c.y + c.height);
};
async function regler3D(page: Page): Promise<string[]> {
  const erreurs = await ouvrir(page, '/fr/neurone/#miroir');
  await attendre3D(page);
  await bouton(page).click();
  await expect(carte(page)).toBeVisible();
  return erreurs;
}

test('chaque réglage change le calcul et le résultat, et une somme négative donne 0', async ({ page }) => {
  const erreurs = await regler3D(page);
  await expect(calcul(page)).toHaveText('0,8 × 0,9 + 0,5 × 0,4 − 0,6 × 0,7 = 0,50');
  await expect(carte(page)).toContainText('Résultat : 0,50');
  await expect(carte(page)).toContainText('La somme dépasse 0');
  await curseur(page, 'Poids 1').focus();
  await page.keyboard.press('Home'); // au clavier, jusqu'à −1
  await expect(curseur(page, 'Poids 1')).toHaveAttribute('aria-valuetext', '−1,0');
  await curseur(page, 'Entrée 2').fill('0');
  await expect(calcul(page)).toHaveText('−0,8 × 1,0 + 0,0 × 0,4 − 0,6 × 0,7 = −1,22');
  await expect(carte(page)).toContainText('Résultat : 0,00');
  await expect(carte(page)).toContainText('La somme ne dépasse pas 0');
  expect(erreurs).toEqual([]);
});

test('le résultat reste visible pendant le réglage, et les noms des boules sont du côté de l’IA', async ({ page }) => {
  const tailles = (page.viewportSize()?.width ?? 0) < 700 ? [[384, 832], [360, 640], [320, 640], [832, 384]] : [[1280, 800], [768, 1024]];
  for (const [width = 0, height = 0] of tailles) {
    await page.setViewportSize({ width, height });
    await page.goto('about:blank'); // la page s'ouvre à cette taille, sans rien garder de la précédente
    await regler3D(page);
    await curseur(page, 'Poids 1').fill('-1'); // le calcul le plus long à écrire
    await expect(page.locator('.etiquettes span')).toHaveCount(4);
    await expect.poll(async () => page.locator('.etiquettes span').evaluateAll((noms, l) => noms.every((n) => {
      const r = n.getBoundingClientRect();
      return getComputedStyle(n).visibility === 'visible' && r.left > l / 2 - r.width / 2 && r.right <= l && r.top > 0;
    }), width), { message: `${width}x${height} : les noms`, timeout: 8000 }).toBe(true);
    for (const e of [curseur(page, 'Entrée 1'), curseur(page, 'Poids 3'), carte(page).locator('.reglage-ia-resultat')]) expect(await dedans(page, e), `${width}x${height}`).toBe(true);
  }
});

test('la carte se ferme à la croix, au clavier et avec la comparaison, et les réglages restent', async ({ page }) => {
  await regler3D(page);
  await expect(carte(page).getByRole('heading')).toBeFocused();
  await curseur(page, 'Entrée 1').fill('0.1');
  await carte(page).getByRole('button', { name: 'Fermer la carte' }).click();
  await expect(carte(page)).toHaveCount(0);
  // Sur ordinateur, la comparaison reprend sa place et reçoit le clavier ; sur téléphone, il revient au bouton.
  const etroit = await visite(page).getAttribute('data-ecran') === 'etroit';
  await expect(etroit ? bouton(page) : page.locator('#comparaison-nom')).toBeFocused();
  await bouton(page).press('Enter');
  await expect(curseur(page, 'Entrée 1')).toHaveValue('0.1');
  await page.keyboard.press('Escape');
  await expect(carte(page)).toHaveCount(0);
  await expect(page).toHaveURL(/#miroir$/); // Échap ne ferme que la carte
  await bouton(page).click();
  await page.goBack(); // la comparaison se ferme, et la carte avec elle
  if (/#miroir$/.test(page.url())) await page.evaluate(() => { location.hash = ''; });
  await expect(carte(page)).toHaveCount(0);
  await expect(bouton(page)).toHaveCount(0);
});

test('depuis une partie du neurone, le réglage prend la place de sa carte ; ailleurs, il n’existe pas', async ({ page }) => {
  await ouvrir(page, '/fr/neurone/axone/#miroir');
  await attendre3D(page);
  await bouton(page).click();
  await expect(carte(page)).toBeVisible();
  await expect(page).toHaveURL(/\/fr\/neurone\/#miroir$/);
  await page.keyboard.press('Escape');
  await versEchelle(page, 'synapse');
  await expect(page.getByRole('group', { name: /^Force de la synapse/ })).toBeVisible({ timeout: 20_000 });
  await expect(bouton(page)).toHaveCount(0);
});

test('sans 3D, le neurone artificiel se règle aussi', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', JSON.stringify({ image: 'texte', entreeVue: true, guideVu: true })); });
  const erreurs = await ouvrir(page, '/fr/neurone/#miroir');
  await bouton(page).click();
  await curseur(page, 'Poids 3').fill('1');
  await expect(carte(page)).toContainText('Résultat : 1,52');
  await expect(page.locator('.etiquettes')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});
