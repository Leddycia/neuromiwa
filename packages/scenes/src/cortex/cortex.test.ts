import { readFileSync, statSync } from 'node:fs';
import { verifierScene } from '@neuromiwa/engine';
import { describe, expect, it } from 'vitest';
import { cerveau, cortex, neurone } from '../index';
import { STRUCTURES } from '../structures';
import { coucheTouchee, lireCellules, milieux, type FichierCellules } from './cellules';
import { ETAGES, placeNoeud } from './machine';
import { ageDuSignal, ANCIEN, COUCHES, CYCLE_S, DEPARTS, ECART_S, PORTEE_MM, VITESSE } from './rythme';

const racine = new URL('../../../../', import.meta.url);
const manifeste = JSON.parse(readFileSync(new URL('assets/manifest.json', racine), 'utf8')) as { assets: { fichier: string; licence: string; source?: string }[] };
const lire = (nom: string): FichierCellules => JSON.parse(readFileSync(new URL(`assets/cortex/${nom}.json`, racine), 'utf8')) as FichierCellules;
const [fin, leger] = [lireCellules(lire('cellules-fin')), lireCellules(lire('cellules-leger'))];
const versLeFond = { x: 0, y: 0, z: -1 };

describe('scène du cortex', () => {
  it('respecte le contrat, tient dans son budget de poids et se place entre le cerveau et le neurone', () => {
    expect(verifierScene(cortex)).toEqual([]);
    expect(cortex.echelle).toBeGreaterThan(cerveau.echelle);
    expect(cortex.echelle).toBeLessThan(neurone.echelle);
    const chemins = manifeste.assets.map((a) => a.fichier).filter((f) => f.startsWith('assets/cortex/') || /decor\/(tissu|machine)-/.test(f));
    for (const niveau of ['mobile', 'bureau'] as const) {
      const poids = cortex.fichiers[niveau].map((f) => {
        const chemin = chemins.find((c) => c.endsWith(`/${f.split('/').at(-1) ?? ''}`));
        if (!chemin) throw new Error(`Absent du manifeste : ${f}`);
        return statSync(new URL(chemin, racine)).size;
      });
      expect(poids.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(cortex.budgets[niveau].octets);
    }
  });
  it('les données H01 et leurs auteurs sont cités', () => {
    const fichiers = manifeste.assets.filter((a) => a.fichier.startsWith('assets/cortex/'));
    expect(fichiers).toHaveLength(4);
    for (const a of fichiers) {
      expect(a.source).toMatch(/H01.*Shapson-Coe/);
      expect(a.licence).toContain('CC BY 4.0');
    }
  });
  it('chaque couche a ses données', () => {
    expect(STRUCTURES.cortex?.map((s) => s.id)).toEqual(cortex.points);
    expect(cortex.points).toHaveLength(COUCHES);
  });
});

describe('les cellules', () => {
  it('sont toutes là sur ordinateur, une sur trois sur téléphone', () => {
    expect(fin.nombre).toBe(49_173);
    expect(leger.nombre).toBe(Math.ceil(fin.nombre / 3));
  });
  it('le nombre écrit sur chaque carte est celui du relevé', () => {
    const compte = STRUCTURES.cortex?.map((_, i) => fin.couches.filter((c) => c === i + 1).length);
    expect(STRUCTURES.cortex?.map((s) => s.cellules)).toEqual(compte);
  });
  it('ont une taille de cellule et tiennent dans le fragment', () => {
    for (let i = 0; i < fin.nombre; i += 1) {
      const [x = 9, y = 9, z = 9, rayon = 9] = fin.places.subarray(i * 4, i * 4 + 4);
      if (rayon < 0.001 || rayon > 0.025 || Math.abs(x) > 1.2 || Math.abs(y) > 1.9 || Math.abs(z) > 0.12) throw new Error(`Cellule ${i} : ${[x, y, z, rayon].join(', ')}`);
    }
  });
  it('les couches se suivent de la surface vers le fond, sur les deux écrans', () => {
    for (const cellules of [fin, leger]) {
      const hauteurs = milieux(cellules).map((m) => m.y);
      expect(hauteurs).toEqual([...hauteurs].sort((a, b) => b - a));
    }
  });
  it('toucher le milieu d’une couche la choisit ; à côté ou par la tranche, rien', () => {
    for (const cellules of [fin, leger]) milieux(cellules).forEach(({ x, y }, i) => { expect(coucheTouchee(cellules, { x, y, z: 4 }, versLeFond)).toBe(i + 1); });
    expect(coucheTouchee(fin, { x: 2, y: 0, z: 4 }, versLeFond)).toBeNull();
    expect(coucheTouchee(fin, { x: 4, y: 0, z: 0 }, { x: -1, y: 0, z: 0 })).toBeNull();
    expect(coucheTouchee(fin, { x: 0, y: 0, z: 4 }, { x: 0, y: 0, z: 1 })).toBeNull();
  });
  it('un fichier abîmé est refusé', () => {
    const fichier = lire('cellules-leger');
    expect(() => lireCellules({ ...fichier, nombre: 3 })).toThrow(/incomplet/);
    expect(() => lireCellules({ nombre: 1, origine_mm: [0, 0, 0], pas_mm: [1, 1, 1], rayon_pas_mm: 1, places: btoa('\0'.repeat(6)), rayons: btoa('\x01'), couches: btoa('\x09') })).toThrow(/sans couche/);
  });
});

describe('le passage du signal', () => {
  it('suit l’ordre 4, 3, 2, 1, 5, 6, puis la substance blanche', () => {
    const ordre = DEPARTS.map((d, i) => [d, i + 1] as const).sort(([a], [b]) => a - b).map(([, couche]) => couche);
    expect(ordre).toEqual([4, 3, 2, 1, 5, 6, 7]);
  });
  it('rien ne brille avant le premier départ, puis chaque couche recommence au même rythme', () => {
    expect(DEPARTS.map((_, i) => ageDuSignal(i + 1, 0))).toEqual(DEPARTS.map(() => ANCIEN));
    for (let c = 1; c <= COUCHES; c += 1) {
      const depart = DEPARTS[c - 1] ?? 0;
      expect(ageDuSignal(c, depart)).toBe(0);
      expect(ageDuSignal(c, depart + CYCLE_S + 1)).toBeCloseTo(1, 9);
    }
    expect(() => ageDuSignal(8, 1)).toThrow(/inconnue/);
  });
  it('s’éteint avant de repartir : aucun saut visible', () => {
    const reste = Math.exp(-((CYCLE_S - ECART_S) * VITESSE) / PORTEE_MM);
    expect(reste).toBeLessThan(0.01);
  });
  it('commence dès la première seconde', () => { expect(Math.min(...DEPARTS)).toBeLessThan(1); });
});

it('côté IA, chaque couche du réseau est à sa hauteur, l’entrée en bas', () => {
  const hauteurs = ETAGES.map((_, i) => placeNoeud(i, 0).y);
  expect(hauteurs).toEqual([...hauteurs].sort((a, b) => a - b));
  expect(new Set(hauteurs).size).toBe(ETAGES.length);
});
