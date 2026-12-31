import { describe, expect, it } from 'vitest';
import { nombre, relatif } from './nombre';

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
});
