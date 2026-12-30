import { describe, expect, it } from 'vitest';
import LISTE from './cerveau/pieces.json';
import { CADRE, ORIGINES, surLeDessin, zoneDe } from './situation';

const LOBES = ['frontal', 'parietal', 'temporal', 'occipital'];
const dedans = ({ u, v }: { readonly u: number; readonly v: number }): boolean => u > CADRE.gauche && u < CADRE.gauche + CADRE.largeur && v > CADRE.haut && v < CADRE.haut + CADRE.hauteur;

describe('le petit cerveau du repère', () => {
  it('a une zone pour chaque partie extérieure, à gauche comme à droite', () => {
    const cortex = zoneDe('cortex').trace;
    for (const { id, famille } of LISTE.filter((p) => p.famille === 'externe' || (p.famille === 'lobe' && p.id !== 'lobes'))) {
      const zone = zoneDe(id);
      expect(zone.trace, id).toMatch(/^M[-\d. ML]+Z/);
      expect(dedans(zone.milieu), id).toBe(true);
      if (famille === 'lobe' || !id.startsWith('hemisphere')) expect(zone.trace, id).not.toBe(cortex);
    }
    expect(zoneDe('lobe-frontal-gauche')).toEqual(zoneDe('lobe-frontal-droit'));
    expect(zoneDe('hemisphere-droit').trace).toBe(cortex);
  });
  it('se lit comme un vrai cerveau vu de la droite : le front devant, l’occipital derrière, le temporal en bas', () => {
    const [frontal, parietal, temporal, occipital] = LOBES.map((l) => zoneDe(`lobe-${l}`).milieu);
    if (!frontal || !parietal || !temporal || !occipital) throw new Error('Lobe absent');
    expect(frontal.u).toBeGreaterThan(temporal.u);
    expect(temporal.u).toBeGreaterThan(occipital.u);
    expect(parietal.v).toBeLessThan(temporal.v);
    expect(zoneDe('cervelet-gauche').milieu.v).toBeGreaterThan(parietal.v);
  });
  it('place le visiteur : l’avant de la scène à droite, le haut en haut', () => {
    expect(surLeDessin({ y: 0.02, z: -0.05 })).toEqual({ u: 50, v: -20 });
    expect(dedans(surLeDessin({ y: 0, z: 0 }))).toBe(true);
  });
  it('ne montre un point précis que là où l’origine du tissu est connue', () => {
    expect(Object.entries(ORIGINES).filter(([, o]) => o.precise).map(([scene, o]) => `${scene} ${o.partie}`)).toEqual(['cortex lobe-temporal', 'synapse lobe-temporal']);
    expect(ORIGINES.cerveau).toBeUndefined(); // là, le point suit le visiteur
  });
});
