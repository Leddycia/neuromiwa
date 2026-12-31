import { describe, expect, it } from 'vitest';
import reference from '../../../../calculs/eeg/reference.json';
import { BANDES, DERNIER_DEBUT_S, DUREE_S, ETATS, FENETRE_S, FILTRES, FORCE_MAX, FORCES, lireA, montrer, NOMS, plusForte, tracer } from './lecture';

const CAS = ETATS.flatMap((etat) => NOMS.map((nom) => [etat, nom] as const));

describe('l’EEG montré par le site', () => {
  it.each(CAS)('yeux %s, bande %s : même force et même signal que le calcul en Python', (etat, nom) => {
    const attendu = reference[etat][nom];
    expect(Math.abs(FORCES[etat][nom] - attendu.force)).toBeLessThan(0.001);
    const signal = montrer(etat, nom);
    expect(attendu.signal).toHaveLength(signal.length / 64);
    attendu.signal.forEach((v, i) => { expect(Math.abs((signal[i * 64] ?? NaN) - v)).toBeLessThan(0.002); });
  });
  it.each(ETATS)('yeux %s : les cinq bandes additionnées redonnent la courbe entière', (etat) => {
    const parts = NOMS.map((nom) => montrer(etat, nom));
    montrer(etat, 'toutes').forEach((v, i) => { expect(parts.reduce((somme, p) => somme + (p[i] ?? NaN), 0)).toBeCloseTo(v, 6); });
  });
  it('les bandes se suivent sans trou', () => { NOMS.slice(1).forEach((nom, i) => { expect(BANDES[nom].bas).toBe(BANDES[NOMS[i] ?? 'gamma'].haut); }); });
  it('les deux enregistrements ont la même durée', () => { for (const etat of ETATS) expect(montrer(etat, 'toutes')).toHaveLength(DUREE_S * 128); });
  it('les ondes alpha sont plus fortes yeux fermés', () => { expect(FORCES.fermes.alpha).toBeGreaterThan(FORCES.ouverts.alpha); });
  it('nomme la bande la plus forte', () => { for (const etat of ETATS) expect(FORCES[etat][plusForte(etat)]).toBe(Math.max(...Object.values(FORCES[etat]))); expect(FORCE_MAX).toBe(Math.max(FORCES.fermes[plusForte('fermes')], FORCES.ouverts[plusForte('ouverts')])); });
  it('la courbe tient dans son cadre, partout dans les deux enregistrements', () => {
    for (const etat of ETATS) for (const filtre of FILTRES) for (let debut = 0; debut <= DERNIER_DEBUT_S; debut += FENETRE_S) {
      const points = [...tracer(montrer(etat, filtre), debut).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)];
      expect(points).toHaveLength(FENETRE_S * 128 + 1); // aucune valeur illisible
      const places = points.flatMap(([, x, y]) => [Number(x), Number(y)]);
      expect(Math.min(...places)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...places)).toBeLessThanOrEqual(100);
    }
  });
  it('lit l’instant et la tension sous le doigt, même au-delà des bords', () => {
    const signal = montrer('fermes', 'toutes');
    expect(lireA(signal, 10, 0)).toEqual({ s: 10, uv: signal[1280] });
    expect(lireA(signal, 10, 0.5)).toEqual({ s: 12, uv: signal[1536] });
    expect(lireA(signal, 10, -3).s).toBe(10);
    expect(lireA(signal, DERNIER_DEBUT_S, 4)).toEqual({ s: DUREE_S, uv: signal.at(-1) });
  });
});
