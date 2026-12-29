import { readFileSync } from 'node:fs';
import { Vector3 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { creerTubes, decoderArteres, type FichierArteres, type Morceau } from './arteres';
import { decoderProximite, lireProximite, type FichierProximite } from './penetration';
import LISTE from './pieces.json';

const dossier = new URL('../../../../essais/l3-cerveau-complet/modeles/', import.meta.url);
const lire = (nom: string): unknown => JSON.parse(readFileSync(new URL(nom, dossier), 'utf8'));
const fichier = lire('arteres.json') as FichierArteres;
const proximite = lireProximite(decoderProximite(lire('proximite.json') as FichierProximite));
const arteres = decoderArteres(fichier);
const pointsDe = (id: string): readonly Vector3[] => arteres.filter((m) => m.id === id).flatMap((m) => m.places);
const chemins = ({ places, depart }: Morceau): readonly number[] => places.reduce<number[]>((suite, p, k) => [...suite, k === 0 ? depart : (suite[k - 1] ?? 0) + p.distanceTo(places[k - 1] ?? p)], []);

describe('le fichier des artères', () => {
  it('contient chaque artère de la liste, et rien d’autre', () => {
    expect(new Set(arteres.map((m) => m.id))).toEqual(new Set(LISTE.filter((p) => p.famille === 'artere').map((p) => p.id)));
  });
  it('la gauche est à gauche, la droite à droite, et les artères moyennes vont jusqu’aux côtés', () => {
    expect(Math.max(...pointsDe('artere-cerebrale-moyenne-gauche').map((p) => p.x))).toBeLessThan(0);
    expect(Math.min(...pointsDe('artere-cerebrale-moyenne-gauche').map((p) => p.x))).toBeLessThan(-0.05);
    expect(Math.min(...pointsDe('artere-cerebrale-moyenne-droite').map((p) => p.x))).toBeGreaterThan(0);
    expect(Math.max(...pointsDe('artere-cerebrale-moyenne-droite').map((p) => p.x))).toBeGreaterThan(0.05);
  });
  it('les antérieures vont vers l’avant, au milieu ; les postérieures vers l’arrière', () => {
    expect(Math.min(...pointsDe('arteres-cerebrales-anterieures').map((p) => p.z))).toBeLessThan(-0.04);
    expect(Math.max(...pointsDe('arteres-cerebrales-anterieures').map((p) => Math.abs(p.x)))).toBeLessThan(0.02);
    for (const cote of ['gauche', 'droite']) expect(Math.max(...pointsDe(`artere-cerebrale-posterieure-${cote}`).map((p) => p.z))).toBeGreaterThan(0.03);
  });
  it('quatre artères montent du cou, et le sang passe de l’une à l’autre sans saut', () => {
    const departs = arteres.filter((m) => m.depart === 0);
    expect(departs).toHaveLength(4);
    for (const { places } of departs) expect(places[0]?.y).toBeLessThan(-0.055);
    const connus = arteres.flatMap((m) => { const suite = chemins(m); return m.places.map((place, k) => ({ m, place, chemin: suite[k] ?? 0 })); });
    for (const m of arteres.filter((x) => x.depart > 0)) {
      const debut = m.places[0] ?? new Vector3();
      const ecarts = connus.filter((c) => c.m !== m && c.place.distanceTo(debut) < 0.0025).map((c) => Math.abs(c.chemin - m.depart));
      expect(Math.min(...ecarts), `${m.id}, départ à ${m.depart}`).toBeLessThan(0.02);
    }
  });
  it('les artères du cerveau suivent sa surface, à une épaisseur plausible', () => {
    const duCerveau = arteres.filter((m) => m.id !== 'arteres');
    for (const p of duCerveau.flatMap((m) => m.places)) expect(proximite(p)).toBeLessThan(4);
    for (const r of arteres.flatMap((m) => m.rayons)) { expect(r).toBeGreaterThan(0.0004); expect(r).toBeLessThan(0.003); }
  });
  it('un fichier tronqué ou incomplet est refusé', () => {
    const [premier, ...reste] = fichier.morceaux;
    if (!premier) throw new Error('Fichier vide');
    expect(() => decoderArteres({ ...fichier, morceaux: fichier.morceaux.filter((m) => m.artere !== 'arteres') })).toThrow(/absentes/);
    expect(() => decoderArteres({ ...fichier, morceaux: [{ ...premier, points: btoa('trois') }, ...reste] })).toThrow(/incomplète/);
    expect(() => decoderArteres({ ...fichier, morceaux: [...fichier.morceaux, { ...premier, artere: 'inconnue' }] })).toThrow(/incomplète/);
  });
});

describe('les tubes', () => {
  const droit: Morceau = { id: 'arteres', depart: 0.1, places: [0, 1, 2, 3].map((x) => new Vector3(x, 0, 0)), rayons: [0.5, 0.5, 0.5, 0.5] };
  const sommet = (valeurs: readonly number[], i: number): Vector3 => new Vector3(...valeurs.slice(i * 3, i * 3 + 3));
  it('gardent le rayon mesuré et le chemin du sang', () => {
    const { places, reperes } = creerTubes([droit], 6).amas;
    const corps = Array.from({ length: 4 * 6 }, (_, k) => k + 2 * 6);
    for (const i of corps) expect(Math.hypot(places[i * 3 + 1] ?? 0, places[i * 3 + 2] ?? 0)).toBeCloseTo(0.5, 6);
    expect(corps.filter((i) => i % 6 === 0).map((i) => reperes[i * 4 + 2])).toEqual([0.1, 1.1, 2.1, 3.1]);
  });
  it('sont fermés aux deux bouts, et leur face visible est dehors, même dans les boucles', () => {
    for (const { places, sens, index } of [creerTubes([droit], 6).amas, creerTubes(arteres, 10).amas]) {
      let envers = 0;
      for (let t = 0; t < index.length; t += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => index[t + k] ?? 0) as [number, number, number];
        const face = sommet(places, b).sub(sommet(places, a)).cross(sommet(places, c).sub(sommet(places, a)));
        const dehors = sommet(sens, a).add(sommet(sens, b)).add(sommet(sens, c));
        if (face.length() > 1e-12 && face.normalize().dot(dehors.normalize()) < 0) envers += 1;
      }
      expect(envers / (index.length / 3)).toBeLessThan(0.002);
    }
    expect(Math.min(...creerTubes([droit], 6).amas.places.filter((_, k) => k % 3 === 0))).toBeCloseTo(-0.5, 6);
  });
  it('restent légers sur téléphone', () => {
    expect(creerTubes(arteres, 6).amas.index.length / 3).toBeLessThan(13_000);
    expect(creerTubes(arteres, 10).amas.index.length / 3).toBeLessThan(21_000);
  });
});
