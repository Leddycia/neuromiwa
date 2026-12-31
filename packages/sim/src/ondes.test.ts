import { describe, expect, it } from 'vitest';
import { analyser, forceDe, garder } from './ondes';

const [N, FREQUENCE] = [1024, 128];
const onde = (hertz: number, hauteur: number): readonly number[] => Array.from({ length: N }, (_, i) => hauteur * Math.sin((2 * Math.PI * hertz * i) / FREQUENCE));
const melange = onde(2, 30).map((v, i) => 7 + v + (onde(10, 20)[i] ?? 0));
const spectre = analyser(melange, FREQUENCE);
const ecart = (a: ArrayLike<number>, b: ArrayLike<number>): number => Math.max(...Array.from(a, (v, i) => Math.abs(v - (b[i] ?? NaN))));

describe('les ondes d’un signal', () => {
  it('sépare deux ondes mélangées', () => {
    expect(ecart(garder(spectre, { bas: 8, haut: 12 }), onde(10, 20))).toBeLessThan(1e-9);
    expect(ecart(garder(spectre, { bas: 0.5, haut: 4 }), onde(2, 30))).toBeLessThan(1e-9);
  });
  it('mesure leur force : la hauteur divisée par racine de 2, et rien dans une bande vide', () => {
    expect(forceDe(spectre, { bas: 8, haut: 12 })).toBeCloseTo(20 / Math.SQRT2, 9);
    expect(forceDe(spectre, { bas: 30, haut: 45 })).toBeCloseTo(0, 9);
  });
  it('compte une onde placée à la limite dans la bande du dessus seulement', () => {
    const limite = analyser(onde(8, 10), FREQUENCE);
    expect(forceDe(limite, { bas: 4, haut: 8 })).toBeCloseTo(0, 9);
    expect(forceDe(limite, { bas: 8, haut: 12 })).toBeCloseTo(10 / Math.SQRT2, 9);
  });
  it('ne change pas le signal reçu', () => { expect(melange[0]).toBe(7); });
  it('refuse un nombre de mesures ou une bande qui ne conviennent pas', () => {
    expect(() => analyser([1, 2, 3], FREQUENCE)).toThrow(/puissance de 2/);
    for (const bande of [{ bas: 0, haut: 4 }, { bas: 12, haut: 8 }, { bas: 30, haut: 65 }]) expect(() => garder(spectre, bande)).toThrow(/impossible/);
  });
});
