// À l'intérieur du cerveau, le visiteur se déplace vraiment : il regarde, avance, recule, et le cortex l'arrête.
import { expect, test, type Page } from '@playwright/test';
import type { Moteur } from '@neuromiwa/engine';
import { attendre3D, avancer, glisserDoigts, ouvrir } from './outils';

type Infos = ReturnType<Moteur['infos']>;
const infos = (page: Page): Promise<Infos> => page.evaluate(() => (window as unknown as { neuromiwa: Moteur }).neuromiwa.infos());
const ecartMm = (a: Infos, b: Infos): number => Math.hypot(...a.place.map((v, i) => v - (b.place[i] ?? 0))) * 1000;
// L'élan d'un geste met un instant à finir : on attend que la caméra soit posée.
// Relue aussitôt, elle n'a pas encore bougé et paraît posée : on laisse passer 200 ms et deux images avant de comparer.
const laisserPasser = (page: Page): Promise<void> => page.evaluate(() => new Promise<void>((fini) => { setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => fini())), 200); }));
async function posee(page: Page): Promise<Infos> {
  let avant = await infos(page);
  await expect.poll(async () => { await laisserPasser(page); const apres = await infos(page); const bouge = ecartMm(avant, apres) + Math.abs(avant.azimut - apres.azimut) * 100; avant = apres; return bouge; }, { intervals: [0], timeout: 15_000 }).toBeLessThan(0.05);
  return avant;
}
async function entrer(page: Page): Promise<string[]> {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // on entre d'un coup, et rien ne tourne seul
  const erreurs = await ouvrir(page, '/fr/cerveau/');
  await attendre3D(page);
  await page.getByRole('button', { name: 'Entrer dans le cerveau' }).click();
  await expect.poll(async () => (await infos(page)).libre).toBe(true);
  return erreurs;
}
async function glisser(page: Page, dx: number, tactile: boolean, bouton: 'left' | 'right' = 'left'): Promise<void> {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const [x, y] = [width / 2 - dx / 2, height * 0.45];
  if (tactile) { await glisserDoigts(page, [{ de: [x, y], a: [x + dx, y] }]); return; }
  await page.mouse.move(x, y);
  await page.mouse.down({ button: bouton });
  await page.mouse.move(x + dx, y, { steps: 8 });
  await page.mouse.up({ button: bouton });
}

test('à l’intérieur, on regarde autour de soi sans changer de place, puis on avance', async ({ page }, { project }) => {
  const tactile = project.name === 'telephone';
  const erreurs = await entrer(page);
  const depart = await posee(page);
  await glisser(page, 160, tactile);
  const tourne = await posee(page);
  expect(Math.abs(tourne.azimut - depart.azimut)).toBeGreaterThan(0.2);
  expect(ecartMm(depart, tourne), 'regarder ne déplace pas').toBeLessThan(0.1);
  await glisser(page, -160, tactile);
  await posee(page);
  await avancer(page, 1, tactile);
  const plusLoin = await posee(page);
  expect(ecartMm(depart, plusLoin)).toBeGreaterThan(12);
  expect(plusLoin.libre, 'toujours à l’intérieur').toBe(true);
  expect(erreurs).toEqual([]);
});

test('on glisse de côté : deux doigts, ou le bouton droit', async ({ page }, { project }) => {
  const tactile = project.name === 'telephone';
  await entrer(page);
  await avancer(page, 1, tactile); // au large de la paroi
  const depart = await posee(page);
  if (tactile) await glisserDoigts(page, [{ de: [120, 380], a: [240, 380] }, { de: [180, 380], a: [300, 380] }]);
  else await glisser(page, 240, false, 'right');
  const cote = await posee(page);
  expect(ecartMm(depart, cote)).toBeGreaterThan(4);
  expect(Math.abs(cote.azimut - depart.azimut), 'le regard garde son sens').toBeLessThan(0.02);
});

test('en reculant, on sort et on retrouve le cerveau entier, qui tourne de nouveau sous la main', async ({ page }, { project }) => {
  const tactile = project.name === 'telephone';
  const erreurs = await entrer(page);
  for (let i = 0; i < 12 && (await infos(page)).eloignement < 0.7; i += 1) { await avancer(page, -1, tactile); await page.waitForTimeout(250); }
  const dehors = await posee(page);
  expect(dehors.libre).toBe(false);
  await expect(page.getByRole('status')).toHaveText('Vu de l’extérieur');
  await expect(page.getByRole('button', { name: 'Entrer dans le cerveau' })).toBeVisible();
  await glisser(page, 160, tactile);
  const tourne = await posee(page);
  expect(ecartMm(dehors, tourne), 'dehors, on tourne autour du modèle').toBeGreaterThan(20);
  expect(Math.abs(Math.hypot(...tourne.place) - Math.hypot(...dehors.place)) * 1000, 'le cerveau reste au centre').toBeLessThan(3);
  expect(erreurs).toEqual([]);
});

test('contre le cortex, avancer encore fait plonger dans ses couches', async ({ page }, { project }) => {
  const tactile = project.name === 'telephone';
  const erreurs = await entrer(page);
  for (let i = 0; i < 40 && !page.url().includes('cortex'); i += 1) await avancer(page, 1, tactile);
  await expect.poll(async () => (await infos(page)).scene, { timeout: 20_000 }).toBe('cortex');
  expect(erreurs).toEqual([]);
});

test('après avoir buté contre le cortex, aller de côté puis avancer une fois ne fait pas plonger', async ({ page }, { project }) => {
  const tactile = project.name === 'telephone';
  await entrer(page);
  const bute = async (): Promise<boolean> => { for (let i = 0; i < 9; i += 1) { if ((await infos(page)).bute) return true; await page.waitForTimeout(100); } return false; };
  const buter = async (): Promise<void> => {
    if (!tactile) { await page.keyboard.down('ArrowUp'); await expect.poll(async () => (await infos(page)).bute, { timeout: 20_000, intervals: [50] }).toBe(true); await page.keyboard.up('ArrowUp'); }
    for (let i = 0; tactile && i < 20 && !(await bute()); i += 1) {
      await glisser(page, i % 2 ? -40 : 40, tactile); // un regard remet la poussée à zéro ; plus court, ce serait un toucher, qui choisit une structure
      await avancer(page, 1, tactile);
    }
    expect(await infos(page), 'il bute, sans plonger').toMatchObject({ scene: 'cerveau', bute: true });
  };
  for (const cote of [100, -100]) {
    await buter();
    if (tactile) await glisserDoigts(page, [{ de: [150, 380], a: [150 + cote, 380] }, { de: [210, 380], a: [210 + cote, 380] }]);
    else await glisser(page, cote, false, 'right');
    await page.waitForTimeout(300);
    expect((await infos(page)).bute, `de côté (${cote} px), la poussée est oubliée`).toBe(false);
    await avancer(page, 1, tactile);
    await page.waitForTimeout(700);
    expect((await infos(page)).scene).toBe('cerveau');
  }
  expect(page.url()).not.toContain('cortex');
});

test('au clavier, une flèche tenue contre le cortex fait plonger aussi', async ({ page }, { project }) => {
  test.skip(project.name === 'telephone', 'pas de clavier');
  const erreurs = await entrer(page);
  await page.keyboard.down('ArrowUp');
  await expect.poll(async () => (await infos(page)).scene, { timeout: 30_000 }).toBe('cortex');
  await page.keyboard.up('ArrowUp');
  expect(erreurs).toEqual([]);
});

test('dans un panneau ouvert, les flèches ne déplacent personne', async ({ page }, { project }) => {
  test.skip(project.name === 'telephone', 'pas de clavier');
  await entrer(page);
  const avant = await posee(page);
  await page.locator('.versMenu').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  for (const touche of ['ArrowDown', 'ArrowUp', 'ArrowLeft']) { await page.keyboard.down(touche); await page.waitForTimeout(250); await page.keyboard.up(touche); }
  expect(ecartMm(avant, await posee(page))).toBeLessThan(0.1);
});

test('au clavier, les flèches avancent, tournent et déplacent de côté, et restent aux réglages quand il le faut', async ({ page }, { project }) => {
  test.skip(project.name === 'telephone', 'pas de clavier');
  await entrer(page);
  const tenir = async (touche: string): Promise<Infos> => { await page.keyboard.down(touche); await page.waitForTimeout(500); await page.keyboard.up(touche); return posee(page); };
  const depart = await posee(page);
  const devant = await tenir('ArrowUp');
  expect(ecartMm(depart, devant)).toBeGreaterThan(5);
  const tourne = await tenir('ArrowRight');
  expect(Math.abs(tourne.azimut - devant.azimut)).toBeGreaterThan(0.2);
  expect(ecartMm(devant, tourne)).toBeLessThan(0.1);
  await page.keyboard.down('Shift');
  const cote = await tenir('ArrowUp');
  await page.keyboard.up('Shift');
  expect(((cote.place[1] ?? 0) - (tourne.place[1] ?? 0)) * 1000, 'vers le haut').toBeGreaterThan(3);
  await page.getByRole('button', { name: 'Comparer à l’IA' }).click();
  await page.getByRole('slider', { name: 'Faire glisser' }).focus();
  const avant = await posee(page);
  expect(ecartMm(avant, await tenir('ArrowLeft'))).toBeLessThan(0.1);
});
