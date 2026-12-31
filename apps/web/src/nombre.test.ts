import { describe, expect, it } from 'vitest';
import { ecrireCalcul, ecrireSomme, nombre, relatif } from './nombre';

describe('nombres écrits sur le site', () => {
  it('écrit un nombre négatif avec le vrai signe moins', () => {
    expect(relatif('fr', -14.2, 1)).toBe('−14,2');
    expect(relatif('en', -0.5, 2)).toBe('−0.50');
  });
  it('n’écrit jamais de signe devant un zéro', () => {
    expect(relatif('fr', Math.round(-0.3), 0)).toBe('0');
    expect(relatif('ht', -0.04, 1)).toBe('0,0');
    expect(relatif('en', -0.004, 2)).toBe('0.00');
  });
  it('suit la langue de la page', () => {
    expect([nombre('fr', 14.54, 1), nombre('ht', 14.54, 1), nombre('en', 14.54, 1)]).toEqual(['14,5', '14,5', '14.5']);
  });
  it('écrit un calcul entier, un poids négatif devenant une soustraction', () => {
    expect(ecrireCalcul('fr', [{ valeur: 0.8, poids: 0.9 }, { valeur: 0.6, poids: -0.7 }], 0.3)).toBe('0,8\u00a0×\u00a00,9 −\u00a00,6\u00a0×\u00a00,7 =\u00a00,30');
  });
  it('écrit une somme avec son biais, arrondie', () => {
    expect(ecrireSomme('fr', { poids: [4.128, 9.41], biais: -6.984 }, [0.5, 0.7], 1.667)).toBe('0,50\u00a0×\u00a04,13 +\u00a00,70\u00a0×\u00a09,41 −\u00a06,98 ≈\u00a01,7');
    expect(ecrireSomme('en', { poids: [-1, -2], biais: 1 }, [0.5, 0.7], -0.9)).toBe('−0.50\u00a0×\u00a01.00 −\u00a00.70\u00a0×\u00a02.00 +\u00a01.00 ≈\u00a0−0.9');
  });
});
