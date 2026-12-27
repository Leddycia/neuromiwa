import { REPOS_MV } from '@neuromiwa/sim';
import { describe, expect, it } from 'vitest';
import { ajouterEntree, DUREE_MS, lieuDe, NIVEAU_REPOS, pointe, repondre, tracer, type Serie } from './essai';

const envoyer = (gestes: readonly number[]): Serie | null => gestes.reduce<Serie | null>((serie, instant) => ajouterEntree(serie, instant), null);
const lieuFinal = (gestes: readonly number[]): string => {
  const serie = envoyer(gestes);
  if (!serie) throw new Error('Aucune entrée');
  return lieuDe(repondre(serie.departs), DUREE_MS);
};

describe('le neurone sans 3D', () => {
  it('part du repos et y revient, sans entrée comme après une impulsion', () => {
    const calme = repondre([]);
    expect(calme.impulsion).toBeNull();
    for (const v of calme.tensions) expect(v).toBeCloseTo(REPOS_MV, 0);
    expect(Math.abs((repondre([0, 0.4, 0.8]).tensions.at(-1) ?? 0) - REPOS_MV)).toBeLessThan(5);
  });
  it.each([[[0]], [[0, 0.5]], [[0, 0.1]]])('%j : une ou deux entrées ne suffisent pas', (gestes) => { expect(lieuFinal(gestes)).toBe('somme'); });
  it.each([0.1, 0.25, 0.5, 0.75, 1])('trois entrées, une toutes les %f s, franchissent le seuil, comme dans la scène en 3D', (ecart) => {
    expect(lieuFinal([0, ecart, 2 * ecart])).toBe('impulsion');
  });
  it('trois entrées trop espacées s’effacent une à une', () => { expect(lieuFinal([0, 3, 6])).toBe('somme'); });

  it('n’annonce l’impulsion qu’au moment où elle passe', () => {
    const reponse = repondre([0, 0.4, 0.8]);
    const instant = reponse.impulsion ?? Number.NaN;
    expect(instant).toBeGreaterThan(0.8);
    expect([lieuDe(reponse, instant - 0.05), lieuDe(reponse, instant)]).toEqual(['somme', 'impulsion']);
  });
  it('une nouvelle entrée ne change rien à la courbe déjà dessinée', () => {
    const [avant, apres] = [repondre([0, 0.5]), repondre([0, 0.5, 2])];
    const dessinees = Math.floor(2 / avant.pas);
    expect(apres.tensions.slice(0, dessinees)).toEqual(avant.tensions.slice(0, dessinees));
  });
  it('chaque entrée arrive après son départ, dans l’ordre des gestes', () => {
    const { arrivees } = repondre([0, 0.4, 0.8]);
    expect(arrivees).toHaveLength(3);
    arrivees.forEach((a, i) => { expect(a).toBeGreaterThan(i * 0.4); });
  });
});

describe('les séries d’entrées', () => {
  it('la première entrée ouvre une série, et compte à partir de zéro', () => { expect(envoyer([120])).toEqual({ debut: 120, departs: [0] }); });
  it('des entrées rapprochées restent dans la même série', () => { expect(envoyer([120, 120.5, 121.25])).toEqual({ debut: 120, departs: [0, 0.5, 1.25] }); });
  it('après une pause, ou au bout de la courbe, une autre série commence', () => {
    expect(envoyer([10, 15])).toEqual({ debut: 15, departs: [0] });
    const suite = Array.from({ length: 12 }, (_, i) => 10 + i);
    expect(envoyer(suite)?.debut).toBeGreaterThan(10);
  });
});

describe('le tracé', () => {
  it('va d’un bord à l’autre du cadre, sans en sortir', () => {
    const points = [...tracer(repondre([0, 0.4, 0.8])).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);
    expect(points.at(0)?.[0]).toBe(0);
    expect(points.at(-1)?.[0]).toBe(100);
    for (const [x, y] of points) for (const v of [x, y]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
  });
  it('le point qui avance reste sur la courbe, du début à la fin', () => {
    const reponse = repondre([0, 0.4, 0.8]);
    expect(pointe(reponse, -1)).toEqual(pointe(reponse, 0));
    expect(pointe(reponse, 0).x).toBe(0);
    expect(pointe(reponse, 0).y).toBeCloseTo(NIVEAU_REPOS, 0);
    expect(pointe(reponse, 5).x).toBe(50);
    expect(pointe(reponse, 99)).toEqual(pointe(reponse, DUREE_MS));
    expect(pointe(reponse, (reponse.impulsion ?? 0) + 0.2).y).toBeLessThan(NIVEAU_REPOS / 2);
  });
  it('le repos est en bas, l’impulsion monte', () => {
    const hauteurs = [...tracer(repondre([0, 0.4, 0.8])).matchAll(/ (-?[\d.]+)(?=L|$)/g)].map(([, y]) => Number(y));
    expect(NIVEAU_REPOS).toBeGreaterThan(70);
    expect(Math.min(...hauteurs)).toBeLessThan(20);
  });
});
