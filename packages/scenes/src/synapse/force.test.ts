import { describe, expect, it } from 'vitest';
import { approcher, DEPART, FORCES, lireForce, rangsDe, REGLAGES } from './force';
import { RECEPTEURS } from './lieux';

const croissants = (valeurs: readonly number[]): boolean => valeurs.every((v, i) => i === 0 || v > (valeurs[i - 1] ?? Infinity));

describe('la force de la synapse', () => {
  it('trois réglages, du plus faible au plus fort : récepteurs, réponse et poids montent ensemble', () => {
    expect(FORCES).toEqual(['faible', 'moyenne', 'forte']);
    expect(DEPART).toBe('moyenne');
    for (const cle of ['recepteurs', 'reponse', 'poids'] as const) expect(croissants(FORCES.map((f) => REGLAGES[f][cle])), cle).toBe(true);
    expect(REGLAGES.forte.recepteurs).toBe(RECEPTEURS.length);
    for (const f of FORCES) expect(REGLAGES[f].poids).toBeLessThan(1); // le poids affaiblit toujours un peu : la valeur qui ressort ne dépasse jamais celle qui entre
  });
  it('une valeur inconnue revient au réglage de départ', () => { expect(['forte', 'faible', '', 'pirate'].map(lireForce)).toEqual(['forte', 'faible', DEPART, DEPART]); });
  it('le passage d’un réglage à l’autre est doux, s’arrête juste, et ne dépasse jamais', () => {
    expect(approcher(0.3, 1, 0)).toBeCloseTo(0.3, 9);
    const pas = Array.from({ length: 120 }).reduce<readonly number[]>((suite) => [...suite, approcher(suite.at(-1) ?? 0, 1, 1 / 60)], [0.3]);
    expect(pas[1]).toBeLessThan(0.4);
    expect(pas.every((v, i) => i === 0 || v >= (pas[i - 1] ?? 0))).toBe(true);
    expect(pas.at(-1)).toBe(1);
    expect(approcher(1, 0.3, 60)).toBe(0.3); // après un saut dans le temps, il est arrivé
  });
});

describe('les récepteurs présents', () => {
  const rangs = rangsDe(RECEPTEURS);
  const presents = (nombre: number): typeof RECEPTEURS => RECEPTEURS.filter((_, i) => (rangs[i] ?? Infinity) <= nombre);
  it('chacun a son rang, toujours le même, et le premier est au milieu du contact', () => {
    expect(rangs).toEqual(rangsDe(RECEPTEURS));
    expect(rangs.toSorted((a, b) => a - b)).toEqual(RECEPTEURS.map((_, i) => i + 1));
    const premier = RECEPTEURS[rangs.indexOf(1)];
    expect(premier?.length()).toBeCloseTo(Math.min(...RECEPTEURS.map((r) => r.length())), 9);
  });
  it('chaque réglage en montre nettement plus que le précédent, et le plus fort les montre tous', () => {
    const nombres = FORCES.map((f) => presents(REGLAGES[f].recepteurs).length);
    expect(nombres).toEqual(FORCES.map((f) => REGLAGES[f].recepteurs));
    nombres.slice(1).forEach((n, i) => { expect(n).toBeGreaterThanOrEqual((nombres[i] ?? 0) * 1.5); });
  });
  it('même peu nombreux, ils restent répartis sur tout le contact', () => {
    const large = (places: typeof RECEPTEURS, axe: 'x' | 'z'): number => Math.max(...places.map((p) => p[axe])) - Math.min(...places.map((p) => p[axe]));
    for (const axe of ['x', 'z'] as const) expect(large(presents(REGLAGES.faible.recepteurs), axe)).toBeGreaterThan(large(RECEPTEURS, axe) * 0.7);
  });
});
