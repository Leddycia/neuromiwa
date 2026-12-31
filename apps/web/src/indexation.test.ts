import { describe, expect, it } from 'vitest';
import { consigne } from './indexation';

const CACHEE = { index: false, follow: false };

describe('moteurs de recherche', () => {
  it('laisse trouver un site qui a une adresse publique', () => {
    expect(consigne(true)).toBeUndefined();
    expect(consigne(true, 'cerveau')).toBeUndefined();
  });
  it('cache un site sans adresse publique : essai sur ce PC ou préversion', () => {
    expect(consigne(false)).toEqual(CACHEE);
    expect(consigne(false, 'cerveau')).toEqual(CACHEE);
  });
  it('cache toujours la scène témoin, qui ne sert qu’aux essais', () => { expect(consigne(true, 'temoin')).toEqual(CACHEE); });
});
