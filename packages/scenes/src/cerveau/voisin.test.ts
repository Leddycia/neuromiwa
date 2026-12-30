import { describe, expect, it } from 'vitest';
import { creerVoisin } from './voisin';

const REPERES = [
  { x: 0.05, y: 0, z: -0.06, partie: 'lobe-frontal-droit' },
  { x: -0.05, y: 0, z: -0.06, partie: 'lobe-frontal-gauche' },
  { x: 0.05, y: 0, z: 0.07, partie: 'lobe-occipital-droit' },
];

describe('la partie la plus proche du visiteur', () => {
  it('nomme celle du sommet le plus proche', () => {
    const proche = creerVoisin(REPERES);
    expect(proche({ x: 0.04, y: 0.01, z: -0.05 })).toBe('lobe-frontal-droit');
    expect(proche({ x: -0.04, y: 0.01, z: -0.05 })).toBe('lobe-frontal-gauche');
    expect(proche({ x: 0.02, y: 0, z: 0.05 })).toBe('lobe-occipital-droit');
  });
  it('garde sa réponse tant que le visiteur bouge de moins de 1 mm, puis la reprend', () => {
    const proche = creerVoisin(REPERES);
    expect(proche({ x: 0.0002, y: 0, z: -0.06 })).toBe('lobe-frontal-droit');
    expect(proche({ x: -0.0002, y: 0, z: -0.06 })).toBe('lobe-frontal-droit');
    expect(proche({ x: -0.0012, y: 0, z: -0.06 })).toBe('lobe-frontal-gauche');
  });
  it('ne dit rien sans aucun repère', () => { expect(creerVoisin([])({ x: 0, y: 0, z: 0 })).toBeNull(); });
});
