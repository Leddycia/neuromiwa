import { readFileSync } from 'node:fs';
import type { Vector3 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { creerRubans, decoderFaisceaux, type FichierFaisceaux } from './faisceaux';
import { reunir } from './fils';
import { decoderProximite, lireProximite, type FichierProximite } from './penetration';
import LISTE from './pieces.json';

const dossier = new URL('../../../../essais/l3-cerveau-complet/modeles/', import.meta.url);
const lire = (nom: string): unknown => JSON.parse(readFileSync(new URL(nom, dossier), 'utf8'));
const fichier = lire('faisceaux.json') as FichierFaisceaux;
const proximite = lireProximite(decoderProximite(lire('proximite.json') as FichierProximite));
const faisceaux = decoderFaisceaux(fichier);
const pointsDe = (id: string): readonly Vector3[] => faisceaux.find((f) => f.id === id)?.fibres.flat() ?? [];
const moyenne = (points: readonly Vector3[], axe: 'x' | 'y' | 'z'): number => points.reduce((s, p) => s + p[axe], 0) / points.length;

describe('le fichier des faisceaux', () => {
  it('contient chaque faisceau de la liste, et rien d’autre', () => {
    expect(faisceaux.map((f) => f.id)).toEqual(LISTE.filter((p) => p.famille === 'faisceau').map((p) => p.id));
  });
  it('garde les fibres dans le cerveau', () => {
    const tous = faisceaux.flatMap((f) => f.fibres.flat());
    expect(tous.filter((p) => proximite(p) > 1).length / tous.length).toBeLessThan(0.01);
  });
  it.each(['voie-motrice', 'faisceau-arque', 'cingulum'])('%s : la gauche est à gauche, la droite à droite', (nom) => {
    const cote = (fin: string): number => moyenne(pointsDe(LISTE.find((p) => p.id === `${nom}-${fin}`) ? `${nom}-${fin}` : `${nom}-droit`), 'x');
    expect(cote('gauche')).toBeLessThan(0);
    expect(cote('droite')).toBeGreaterThan(0.01);
  });
  it('le corps calleux passe d’un côté à l’autre, chaque voie motrice descend', () => {
    const calleux = faisceaux.find((f) => f.id === 'corps-calleux')?.fibres ?? [];
    expect(calleux.filter((f) => Math.min(...f.map((p) => p.x)) < 0.003 && Math.max(...f.map((p) => p.x)) > 0.005).length / calleux.length).toBeGreaterThan(0.95);
    for (const id of ['voie-motrice-gauche', 'voie-motrice-droite']) {
      for (const fibre of faisceaux.find((f) => f.id === id)?.fibres ?? []) expect((fibre[0]?.y ?? 0) - (fibre.at(-1)?.y ?? 0)).toBeGreaterThan(0.07);
    }
  });
  it('un fichier tronqué ou incomplet est refusé', () => {
    const [premier, ...reste] = fichier.faisceaux;
    if (!premier) throw new Error('Fichier vide');
    expect(() => decoderFaisceaux({ ...fichier, faisceaux: reste })).toThrow(/absents/);
    expect(() => decoderFaisceaux({ ...fichier, faisceaux: [{ ...premier, nombre: premier.nombre + 1 }, ...reste] })).toThrow(/incomplet/);
    expect(() => decoderFaisceaux({ ...fichier, points: 0 })).toThrow(/incomplet/);
  });
});

const MORCEAUX = (fichier.points - 1) * 2; // par fibre
const BORDS = (MORCEAUX + 1) * 2;

describe('les rubans', () => {
  const { amas, tranches } = creerRubans(faisceaux);
  const { forme } = reunir([amas]);
  it('une tranche par faisceau, bout à bout, sans rien oublier', () => {
    let suivant = 0;
    for (const { id, fibres } of faisceaux) {
      expect(tranches.get(id)).toEqual({ debut: suivant, nombre: fibres.length * MORCEAUX * 6 });
      suivant += tranches.get(id)?.nombre ?? 0;
    }
    expect(forme.index?.count).toBe(suivant);
  });
  it('chaque fibre finit en pointe, et son chemin avance toujours', () => {
    const reperes = forme.getAttribute('reperes');
    for (let n = 0; n < reperes.count; n += BORDS) {
      expect([reperes.getY(n), reperes.getY(n + BORDS - 1)]).toEqual([0, 0]);
      for (let k = 2; k < BORDS; k += 2) expect(reperes.getZ(n + k)).toBeGreaterThan(reperes.getZ(n + k - 2));
    }
  });
  it('aucune direction n’est vide : le ruban garde sa largeur partout', () => {
    const sens = forme.getAttribute('sens');
    for (let i = 0; i < sens.count; i += 1) expect(Math.hypot(sens.getX(i), sens.getY(i), sens.getZ(i))).toBeCloseTo(1, 4);
  });
});
