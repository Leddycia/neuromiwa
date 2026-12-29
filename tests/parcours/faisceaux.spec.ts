import { expect, test, type Page } from '@playwright/test';
import type { Moteur } from '@neuromiwa/engine';
import { attendre3D, ouvrir, ouvrirCarte } from './outils';

// Les grands faisceaux de fibres : calculés à partir de l'IRM d'une autre personne, invisibles tant qu'on ne les choisit pas.
const PROVENANCE = 'Trajet calculé par ordinateur à partir de l’IRM d’une autre personne';

// Part des points de l'image où une onde passe sur une fibre : crème à un instant, clairs et bleutés un instant plus tard.
// Le contour du cerveau a ses propres ondes : la couleur bleutée seule ne prouverait rien.
const passageDesOndes = (page: Page, id: string): Promise<number> => page.evaluate((point) => {
  const { neuromiwa } = window as unknown as { neuromiwa: Moteur };
  const [largeur, hauteur] = [neuromiwa.toile.width, neuromiwa.toile.height];
  const lire = (instant: number): Uint8ClampedArray => {
    neuromiwa.figer(instant);
    const copie = Object.assign(document.createElement('canvas'), { width: largeur, height: hauteur }).getContext('2d', { willReadFrequently: true });
    if (!copie) throw new Error('Mesure impossible');
    copie.drawImage(neuromiwa.toile, 0, 0);
    return copie.getImageData(0, 0, largeur, hauteur).data;
  };
  neuromiwa.choisir(point);
  neuromiwa.regarder('depart');
  neuromiwa.figer(60);
  const [avant, apres] = [lire(64), lire(64.4)];
  let points = 0;
  for (let i = 0; i < avant.length; i += 4) {
    const creme = (avant[i] ?? 0) > 170 && (avant[i + 1] ?? 0) > 140 && (avant[i] ?? 0) > (avant[i + 2] ?? 0) + 25;
    if (creme && (apres[i + 2] ?? 0) > 190 && (apres[i + 2] ?? 0) > (apres[i] ?? 0) + 8) points += 1;
  }
  return points / (largeur * hauteur);
}, id);

test('un faisceau se choisit dans la liste, et sa carte dit d’où il vient', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  await page.locator('.versStructures').click();
  await page.getByRole('link', { name: 'Corps calleux' }).click();
  await expect(page).toHaveURL(/\/fr\/cerveau\/corps-calleux\/$/);
  await ouvrirCarte(page, 'corps-calleux');
  await expect(page.getByText('Le principal faisceau de fibres entre les deux hémisphères.')).toBeVisible();
  await expect(page.getByText(PROVENANCE)).toBeVisible();
  expect(erreurs).toEqual([]);
});

for (const mouvement of ['no-preference', 'reduce'] as const) {
  test(`des ondes parcourent les fibres, sauf si le visiteur réduit les mouvements (mouvement : ${mouvement})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: mouvement });
    const erreurs = await ouvrir(page, '/fr/cerveau/corps-calleux/');
    await attendre3D(page);
    const [faisceau, thalamus] = [await passageDesOndes(page, 'corps-calleux'), await passageDesOndes(page, 'thalamus-droit')];
    console.log(`ondes (${mouvement}) : corps calleux ${(faisceau * 1e4).toFixed(2)} points sur 10 000, thalamus ${(thalamus * 1e4).toFixed(2)}`);
    if (mouvement === 'reduce') expect([faisceau, thalamus]).toEqual([0, 0]);
    else {
      expect(faisceau).toBeGreaterThan(5e-4);
      expect(faisceau, 'le contour du cerveau n’explique pas la mesure').toBeGreaterThan(5 * thalamus);
    }
    expect(erreurs).toEqual([]);
  });
}

for (const [langue, nom] of [['ht', 'Fèso ake goch'], ['en', 'Left arcuate fasciculus']] as const) {
  test(`un faisceau a son adresse et son nom en « ${langue} »`, async ({ page }) => {
    const erreurs = await ouvrir(page, `/${langue}/cerveau/faisceau-arque-gauche/`);
    await attendre3D(page);
    await ouvrirCarte(page, 'faisceau-arque-gauche');
    await expect(page.getByRole('heading', { name: nom })).toBeVisible();
    expect(erreurs).toEqual([]);
  });
}
