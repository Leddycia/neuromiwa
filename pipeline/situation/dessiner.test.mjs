import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contours, simplifier } from './contours.mjs';
import { derouler, peindre } from './dessiner.mjs';
import { resserrer } from '../lobes/porter.mjs';

const disque = (cote, rayon) => Float32Array.from({ length: cote * cote }, (_, i) => Math.min(1, Math.max(0, rayon - Math.hypot((i % cote) - cote / 2, Math.floor(i / cote) - cote / 2) + 0.5)));

test('le contour d’un disque est une seule boucle, à la bonne distance du centre', () => {
  const boucles = contours(disque(60, 20), 60, 60, 1);
  assert.equal(boucles.length, 1);
  for (const [x, y] of boucles[0]) assert.ok(Math.abs(Math.hypot(x - 30, y - 30) - 20) < 0.6);
  assert.ok(boucles[0].length < 60, 'peu de points');
});

test('une tache minuscule est ignorée, et une ligne droite perd ses points inutiles', () => {
  assert.deepEqual(contours(disque(20, 2), 20, 20, 1), []);
  assert.deepEqual(simplifier([[0, 0], [1, 0.1], [2, 0], [3, 0]], 0.2), [[0, 0], [3, 0]]);
});

test('on voit la surface la plus proche de l’œil', () => {
  const carre = (w, zone) => [[{ u: 0, v: 0, w, zone }, { u: 4, v: 0, w, zone }, { u: 0, v: 4, w, zone }]];
  const cadre = { largeur: 15, hauteur: 15, u0: 0, v0: 0 };
  for (const triangles of [[...carre(1, 'loin'), ...carre(9, 'pres')], [...carre(9, 'pres'), ...carre(1, 'loin')]]) assert.equal(peindre(triangles, cadre).zones[16], 'pres');
});

test('les étiquettes des lobes se relisent comme elles ont été écrites', () => {
  const siennes = Uint8Array.from([1, 1, 1, 0, 4, 4]);
  assert.deepEqual(derouler({ sommets: 6, lobes: Buffer.from(resserrer(siennes)).toString('base64') }), siennes);
});
