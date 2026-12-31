import { describe, expect, it } from 'vitest';
import reference from '../../../calculs/neurone/reference.json';
import { COMPLET, mesurer, MESURE, REPOS_MV, type Reglage } from './index';

const avec = (changements: Partial<Reglage>): Reglage => ({ ...COMPLET, ...changements });

describe('l’expérience, comparée au calcul en Python', () => {
  it.each(reference.map((r) => [JSON.stringify(r.reglage), r] as const))('%s', (_nom, { reglage, impulsions, tensions }) => {
    const releve = mesurer(reglage);
    expect(releve.impulsions).toHaveLength(impulsions.length);
    impulsions.forEach((t, i) => { expect(Math.abs((releve.impulsions[i] ?? Number.NaN) - t)).toBeLessThan(0.1); }); // un dixième de milliseconde
    // Pendant une impulsion, la tension change de plusieurs centaines de mV par ms : on compare entre deux impulsions.
    tensions.forEach((v, ms) => {
      if (impulsions.every((t) => Math.abs(ms - t) > 2)) expect(Math.abs((releve.tensions[Math.round(ms / releve.pas)] ?? Number.NaN) - v)).toBeLessThan(0.5);
    });
  });
});

describe('l’expérience', () => {
  it('couvre toute la mesure, du début à la fin', () => {
    const { tensions, pas } = mesurer(COMPLET);
    expect((tensions.length - 1) * pas).toBeCloseTo(MESURE.fin);
    expect(tensions[0]).toBe(REPOS_MV);
  });
  it('un courant de durée nulle ne change rien', () => { expect(mesurer(avec({ duree: 0 })).impulsions).toEqual([]); });
  it('un courant plus long que la mesure s’arrête avec elle', () => { expect(mesurer(avec({ duree: 500 })).impulsions.at(-1)).toBeLessThan(MESURE.fin); });
});
