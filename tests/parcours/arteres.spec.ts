import { expect, test, type Page } from '@playwright/test';
import type { Moteur } from '@neuromiwa/engine';
import { attendre3D, ouvrir, ouvrirCarte } from './outils';

// Les grandes artères : relevées dans l'IRM d'une autre personne, invisibles tant qu'on ne les choisit pas.
const PROVENANCE = 'Artère relevée dans l’IRM d’une autre personne';

interface Passage { readonly part: number; readonly bord: { readonly x: number; readonly y: number } | null }

// Part des points de l'image où un passage clair arrive sur une artère : rouge vif à un instant, presque blanc un peu plus tard.
// « bord » : le plus à gauche de ces points, en parts de l'écran.
const passageDuSang = (page: Page, id: string): Promise<Passage> => page.evaluate((point) => {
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
  const images = [64, 64.5, 65, 65.5].map(lire); // le battement revient toutes les 2,25 s
  const [avant] = images;
  if (!avant) throw new Error('Mesure impossible');
  let [points, bord]: [number, Passage['bord']] = [0, null];
  for (let i = 0; i < avant.length; i += 4) {
    const rouge = (avant[i] ?? 0) > 170 && (avant[i + 1] ?? 0) < 110 && (avant[i] ?? 0) > (avant[i + 1] ?? 0) + 90;
    if (rouge && images.some((image) => (image[i] ?? 0) > 215 && (image[i + 1] ?? 0) > 150)) {
      points += 1;
      const [x, y] = [((i / 4) % largeur) / largeur, Math.floor(i / 4 / largeur) / hauteur];
      if (!bord || x < bord.x) bord = { x, y };
    }
  }
  return { part: points / (largeur * hauteur), bord };
}, id);

test('une artère se choisit dans la liste, et sa carte dit d’où elle vient', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  await page.locator('.versStructures').click();
  await page.getByRole('link', { name: 'Grandes artères' }).click();
  await expect(page).toHaveURL(/\/fr\/cerveau\/arteres\/$/);
  await ouvrirCarte(page, 'arteres');
  await expect(page.getByText('Elles apportent au cerveau le sang, et donc l’oxygène.')).toBeVisible();
  await expect(page.getByText(PROVENANCE)).toBeVisible();
  expect(erreurs).toEqual([]);
});

for (const mouvement of ['no-preference', 'reduce'] as const) {
  test(`le sang avance dans les artères, sauf si le visiteur réduit les mouvements (mouvement : ${mouvement})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: mouvement });
    const erreurs = await ouvrir(page, '/fr/cerveau/arteres/');
    await attendre3D(page);
    const [arteres, thalamus] = [(await passageDuSang(page, 'arteres')).part, (await passageDuSang(page, 'thalamus-droit')).part];
    console.log(`sang (${mouvement}) : artères ${(arteres * 1e4).toFixed(2)} points sur 10 000, thalamus ${(thalamus * 1e4).toFixed(2)}`);
    if (mouvement === 'reduce') expect([arteres, thalamus]).toEqual([0, 0]);
    else {
      expect(arteres).toBeGreaterThan(5e-4);
      expect(arteres, 'le contour du cerveau n’explique pas la mesure').toBeGreaterThan(5 * thalamus);
    }
    expect(erreurs).toEqual([]);
  });
}

test('toucher une branche ouvre la fiche de cette artère', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/cerveau/arteres/');
  await attendre3D(page);
  const { bord } = await passageDuSang(page, 'arteres');
  if (!bord) throw new Error('Aucune artère visible');
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  // L'image est restée arrêtée : le point touché est celui qui vient d'être mesuré, même si l'ordinateur est chargé. Un appui trop long ne compte pas, d'où la reprise.
  await expect(async () => {
    await page.mouse.click(bord.x * width, bord.y * height); // de face, la droite de la personne est à gauche de l'écran
    await expect(page).toHaveURL(/\/fr\/cerveau\/artere-cerebrale-moyenne-droite\/$/, { timeout: 2000 });
  }).toPass({ timeout: 12_000 });
  expect(erreurs).toEqual([]);
});

for (const [langue, nom] of [['ht', 'Atè serebral mwayen goch'], ['en', 'Left middle cerebral artery']] as const) {
  test(`une artère a son adresse et son nom en « ${langue} »`, async ({ page }) => {
    const erreurs = await ouvrir(page, `/${langue}/cerveau/artere-cerebrale-moyenne-gauche/`);
    await attendre3D(page);
    await ouvrirCarte(page, 'artere-cerebrale-moyenne-gauche');
    await expect(page.getByRole('heading', { name: nom })).toBeVisible();
    expect(erreurs).toEqual([]);
  });
}
