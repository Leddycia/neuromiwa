import { expect, test, type Page } from '@playwright/test';
import type { Moteur } from '@neuromiwa/engine';
import { attendre3D, ouvrir, ouvrirCarte } from './outils';

// Les lobes du cortex : une couleur posée sur le modèle, sans changer sa forme. Le cerveau reste entier autour du lobe choisi.
const PROVENANCE = 'Limites calculées à partir de l’IRM d’une autre personne';
const TEINTES = { frontal: 27, parietal: 126, temporal: 212, occipital: 293 } as const; // en degrés, telles qu'elles s'affichent sous la lumière de la scène
type Lobe = keyof typeof TEINTES;
const LOBES = Object.keys(TEINTES) as readonly Lobe[];

interface Tache { readonly part: number; readonly milieu: { readonly x: number; readonly y: number } }

// Pour chaque teinte, la part des points de l'image qui l'ont franchement, et un point bien à l'intérieur de la tache, en parts de l'écran.
const taches = (page: Page, id: string | null): Promise<Readonly<Record<Lobe, Tache>>> => page.evaluate(({ point, teintes }) => {
  const { neuromiwa } = window as unknown as { neuromiwa: Moteur };
  const [largeur, hauteur] = [neuromiwa.toile.width, neuromiwa.toile.height];
  neuromiwa.choisir(point);
  neuromiwa.regarder('depart');
  neuromiwa.figer(60);
  neuromiwa.figer(64);
  const copie = Object.assign(document.createElement('canvas'), { width: largeur, height: hauteur }).getContext('2d', { willReadFrequently: true });
  if (!copie) throw new Error('Mesure impossible');
  copie.drawImage(neuromiwa.toile, 0, 0);
  const { data } = copie.getImageData(0, 0, largeur, hauteur);
  const teinteDe = (i: number): number | null => {
    const [r, v, b] = [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0];
    const [haut, bas] = [Math.max(r, v, b), Math.min(r, v, b)];
    const ecart = haut - bas;
    if (haut < 70 || ecart / haut < 0.3) return null;
    const secteur = haut === r ? (v - b) / ecart : haut === v ? 2 + (b - r) / ecart : 4 + (r - v) / ecart;
    return (secteur * 60 + 360) % 360;
  };
  const PAS = 12;
  return Object.fromEntries(Object.entries(teintes).map(([nom, teinte]) => {
    const dedans = (x: number, y: number): boolean => {
      const lue = x < 0 || y < 0 || x >= largeur || y >= hauteur ? null : teinteDe((y * largeur + x) * 4);
      return lue !== null && Math.abs(((lue - teinte + 540) % 360) - 180) < 14;
    };
    let [points, mieux, milieu] = [0, -1, { x: 0, y: 0 }];
    for (let y = 0; y < hauteur; y += 2) for (let x = 0; x < largeur; x += 2) {
      if (!dedans(x, y)) continue;
      points += 4;
      if (x % PAS > 0 || y % PAS > 0) continue;
      let autour = 0;
      for (let dy = -4; dy <= 4; dy += 1) for (let dx = -4; dx <= 4; dx += 1) if (dedans(x + dx * PAS, y + dy * PAS)) autour += 1;
      if (autour > mieux) [mieux, milieu] = [autour, { x: x / largeur, y: y / hauteur }];
    }
    return [nom, { part: points / (largeur * hauteur), milieu }];
  })) as Record<Lobe, Tache>;
}, { point: id, teintes: TEINTES });

test('les lobes se choisissent dans la liste, et la carte dit d’où viennent leurs limites', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  await page.locator('.versStructures').click();
  await page.getByRole('link', { name: 'Lobes du cortex' }).click();
  await expect(page).toHaveURL(/\/fr\/cerveau\/lobes\/$/);
  await ouvrirCarte(page, 'lobes');
  await expect(page.getByText('Dans chaque hémisphère, le cortex se divise en quatre lobes')).toBeVisible();
  await expect(page.getByText(PROVENANCE)).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('chaque lobe choisi prend sa couleur, et les autres la perdent', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // sans onde : son bleu est presque celui du lobe temporal
  const erreurs = await ouvrir(page, '/fr/cerveau/lobes/');
  await attendre3D(page);
  const sansChoix = await taches(page, null);
  const ensemble = await taches(page, 'lobes');
  for (const lobe of LOBES) {
    const seul = await taches(page, `lobe-${lobe}-droit`);
    console.log(`${lobe} : sans choix ${(sansChoix[lobe].part * 100).toFixed(2)} %, ensemble ${(ensemble[lobe].part * 100).toFixed(2)} %, seul ${LOBES.map((l) => `${l} ${(seul[l].part * 100).toFixed(2)}`).join(', ')}`);
    expect(seul[lobe].part, lobe).toBeGreaterThan(0.01);
    expect(sansChoix[lobe].part, `${lobe} : le cerveau garde sa couleur sans choix`).toBeLessThan(seul[lobe].part / 5);
    for (const autre of LOBES.filter((l) => l !== lobe)) expect(seul[autre].part, `${autre} ne se colore pas avec ${lobe}`).toBeLessThan(seul[lobe].part / 5);
  }
  expect(erreurs).toEqual([]);
});

test('toucher un lobe coloré ouvre sa fiche', async ({ page }) => {
  const erreurs = await ouvrir(page, '/fr/cerveau/lobes/');
  await attendre3D(page);
  const { temporal, frontal } = await taches(page, 'lobes');
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const plus = temporal.part > frontal.part ? { nom: 'temporal', ...temporal } : { nom: 'frontal', ...frontal };
  // L'image est arrêtée : le point touché est celui qui vient d'être mesuré. Un appui trop long ne compte pas, d'où la reprise.
  await expect(async () => {
    await page.mouse.click(plus.milieu.x * width, plus.milieu.y * height);
    await expect(page).toHaveURL(new RegExp(`/fr/cerveau/lobe-${plus.nom}-(gauche|droit)/$`), { timeout: 2000 });
  }).toPass({ timeout: 12_000 });
  expect(erreurs).toEqual([]);
});

for (const [langue, nom, phrase] of [['ht', 'Lòb oksipital goch', 'Dèyè sèvo a.'], ['en', 'Left occipital lobe', 'At the back of the brain.']] as const) {
  test(`un lobe a sa fiche en « ${langue} »`, async ({ page }) => {
    const erreurs = await ouvrir(page, `/${langue}/cerveau/lobe-occipital-gauche/`);
    await attendre3D(page);
    await ouvrirCarte(page, 'lobe-occipital-gauche');
    await expect(page.getByText(nom).first()).toBeVisible();
    await expect(page.getByText(phrase)).toBeVisible();
    expect(erreurs).toEqual([]);
  });
}
