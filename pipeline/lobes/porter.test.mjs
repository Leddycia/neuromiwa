import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lireVolume, resserrer } from './porter.mjs';

const volume = { forme: [8, 1, 1], origine_mm: [-10, 0, 0] };

test('un sommet prend le lobe du point de cortex le plus proche', () => {
  const chercher = lireVolume(volume, Uint8Array.from([1, 1, 0, 0, 2, 0, 0, 0]));
  assert.equal(chercher([-10.4, 0, 0]), 1);
  assert.equal(chercher([-6.1, 0.3, 0]), 2);
  assert.equal(chercher([-7.4, 0, 0]), 2); // à 1,6 mm du premier lobe et 1,4 mm du second
  assert.equal(chercher([-7.6, 0, 0]), 1);
});

test('loin de tout cortex, un sommet n’a pas de lobe', () => {
  const chercher = lireVolume(volume, Uint8Array.from([1, 0, 0, 0, 0, 0, 0, 0]));
  assert.equal(chercher([-10, 3.5, 0]), 0);
  assert.equal(chercher([40, 0, 0]), 0);
});

test('un volume incomplet est refusé', () => { assert.throws(() => lireVolume(volume, new Uint8Array(3)), /incomplet/); });

test('les suites se relisent à l’identique, même longues', () => {
  const etiquettes = [...Array(600).fill(3), 0, 4, 4];
  const octets = resserrer(etiquettes);
  const relues = Array.from({ length: octets.length / 2 }, (_, i) => Array(octets[2 * i + 1]).fill(octets[2 * i])).flat();
  assert.deepEqual(relues, etiquettes);
  assert.ok(octets.length < 12);
});
