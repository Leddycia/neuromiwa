import { describe, expect, it } from 'vitest';
import { BORNES, constater, ESSAIS, essaiDe, lireA, REGLAGES, tracerMesure, type Essai } from './reglable';

const CONSTATS: Readonly<Record<Essai, string>> = { faible: 'faible', bref: 'une', long: 'plusieurs', sodium: 'bloque', potassium: 'seul' };
const toutes = ({ min, max, pas }: { readonly min: number; readonly max: number; readonly pas: number }): readonly number[] => Array.from({ length: Math.round((max - min) / pas) + 1 }, (_, i) => min + i * pas);

describe('le neurone réglable', () => {
  it.each(Object.entries(ESSAIS))('l’essai « %s » montre ce qu’il annonce', (nom, reglage) => {
    expect(constater(reglage).constat).toBe(CONSTATS[nom as Essai]);
  });
  it('chaque essai reste dans les bornes des curseurs, sur un cran', () => {
    for (const reglage of Object.values(ESSAIS)) for (const cle of REGLAGES) expect(toutes(BORNES[cle])).toContain(reglage[cle]);
  });
  it('reconnaît l’essai en cours, et rien d’autre une fois un curseur déplacé', () => {
    expect(essaiDe({ ...ESSAIS.bref })).toBe('bref');
    expect(essaiDe({ ...ESSAIS.bref, courant: ESSAIS.bref.courant + 1 })).toBeNull();
  });
  it('sans courant, la tension reste au repos', () => { expect(constater({ ...ESSAIS.long, courant: 0 }).constat).toBe('repos'); });
  it('sans courant utile, ce n’est pas la faute des canaux sodium', () => { expect(constater({ ...ESSAIS.faible, sodium: 50 }).constat).toBe('faible'); });
  it('sans canaux sodium, même un courant faible n’est pas en cause : aucun courant ne suffirait', () => {
    for (const [courant, sodium] of [[2, 0], [1, 10]] as const) expect(constater({ courant, duree: 80, sodium, potassium: 100 }).constat).toBe('bloque');
  });
  it('avec tous ses canaux, le neurone ne part jamais seul, même après un courant bref', () => {
    for (const courant of toutes(BORNES.courant)) for (const duree of [1, 2, 3, 5, 10]) expect(constater({ courant, duree, sodium: 100, potassium: 100 }).constat).not.toBe('seul');
  });
  it('la courbe tient dans son cadre, pour les réglages extrêmes', () => {
    for (const courant of [BORNES.courant.min, BORNES.courant.max]) for (const sodium of [BORNES.sodium.min, 100]) for (const potassium of [BORNES.potassium.min, 100]) {
      const { releve } = constater({ courant, duree: BORNES.duree.max, sodium, potassium });
      const points = [...tracerMesure(releve).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)];
      expect(points).toHaveLength(releve.tensions.length); // aucune valeur illisible
      for (const [, x, y] of points) for (const v of [Number(x), Number(y)]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
    }
  });
  it('un courant plus fort rapproche les impulsions, sans les rendre bien plus hautes', () => {
    const [doux, fort] = [constater(ESSAIS.long), constater({ ...ESSAIS.long, courant: 30 })];
    expect(fort.intervalle).toBeLessThan((doux.intervalle ?? 0) - 3);
    expect(Math.abs(fort.sommet - doux.sommet)).toBeLessThan(5);
  });
  it('l’intervalle demande au moins deux impulsions', () => { expect([ESSAIS.faible, ESSAIS.bref].map((r) => constater(r).intervalle)).toEqual([null, null]); });
  it('lit l’instant et la tension sous le doigt, même au-delà des bords', () => {
    const { releve } = constater(ESSAIS.long);
    expect(lireA(releve, 0)).toEqual({ ms: 0, mv: -65 });
    expect(lireA(releve, 2).ms).toBe(100);
    expect(lireA(releve, -1).ms).toBe(0);
  });
});
