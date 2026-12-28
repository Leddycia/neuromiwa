import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { aSonImage, placeSurImage } from './fixes';
import { STRUCTURES } from './structures';

const manifeste = JSON.parse(readFileSync(new URL('../../../assets/manifest.json', import.meta.url), 'utf8')) as { assets: { id: string; fichier: string; octets: number }[] };
const images = manifeste.assets.filter((a) => a.id.startsWith('legere-'));
const SCENES = ['cerveau', 'neurone', 'synapse'] as const;
const toutes = SCENES.flatMap((scene) => (STRUCTURES[scene] ?? []).map(({ id }) => ({ scene, id })));

describe('les images de la version sans 3D', () => {
  it.each(toutes)('$scene : « $id » a ses deux images, et sa place tombe dans l’écran', ({ scene, id }) => {
    expect(aSonImage(scene, id)).toBe(true);
    for (const suffixe of ['', '-etroite']) expect(images.some((i) => i.id === `legere-${scene}-${id}${suffixe}`)).toBe(true);
    for (const [largeur, hauteur] of [[1280, 800], [384, 832]] as const) {
      const place = placeSurImage(scene, id, largeur, hauteur);
      for (const v of [place?.x, place?.y]) { expect(v).toBeGreaterThan(0.02); expect(v).toBeLessThan(0.98); }
    }
  });
  it('chacune reste légère : 150 Ko au plus, l’introduction entière sous 0,5 Mo', () => {
    for (const { octets } of images) expect(octets).toBeLessThan(150_000);
    for (const etroite of [true, false]) {
      const couches = images.filter((i) => i.id.startsWith('legere-entree-') && i.id.endsWith('-etroite') === etroite);
      expect(couches).toHaveLength(5);
      expect(couches.reduce((somme, i) => somme + i.octets, 0)).toBeLessThan(500_000);
    }
  });
});

describe('la place d’une structure sur son image', () => {
  it('au format de l’image, elle ne bouge pas', () => {
    const place = placeSurImage('cerveau', 'thalamus-gauche', 384, 832);
    const double = placeSurImage('cerveau', 'thalamus-gauche', 768, 1664);
    expect(double?.x).toBeCloseTo(place?.x ?? Number.NaN, 6);
    expect(double?.y).toBeCloseTo(place?.y ?? Number.NaN, 6);
  });
  it('sur un écran plus court, l’image déborde en haut et en bas : la place s’éloigne du centre dans la même direction', () => {
    const [longue, courte] = [placeSurImage('cerveau', 'cervelet-gauche', 384, 832), placeSurImage('cerveau', 'cervelet-gauche', 384, 640)];
    expect(courte?.x).toBeCloseTo(longue?.x ?? Number.NaN, 6);
    expect((courte?.y ?? 0) - 0.5).toBeCloseTo((((longue?.y ?? 0) - 0.5) * 832) / 640, 6);
  });
  it('sur un écran court, une image calée en bas garde la distance au bas de l’écran', () => {
    for (const [scene, id] of [['synapse', 'recepteurs'], ['canaux', 'filtre']] as const) {
      const [longue, courte] = [placeSurImage(scene, id, 384, 832), placeSurImage(scene, id, 384, 640)];
      expect((1 - (courte?.y ?? 0)) * 640).toBeCloseTo((1 - (longue?.y ?? 0)) * 832, 6);
    }
  });
  it('sans image, pas de place', () => {
    expect(placeSurImage('cerveau', 'inconnue', 384, 832)).toBeNull();
    expect(placeSurImage('temoin', 'cube', 384, 832)).toBeNull();
    expect(aSonImage('temoin', 'cube')).toBe(false);
  });
});
