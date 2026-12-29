import { describe, expect, it } from 'vitest';
import { BORNES, calculer, changer, DEPART, ecrire, lire, PAS, type Reglage } from './calcul';

const reglage = (...paires: readonly (readonly [number, number])[]): Reglage => paires.map(([valeur, poids]) => ({ valeur, poids }));

describe('calcul du neurone artificiel', () => {
  it('multiplie chaque entrée par son poids, puis additionne', () => {
    expect(calculer(reglage([0.8, 0.5], [0.6, 0.9], [1, -0.4]))).toEqual({ produits: [0.4, 0.54, -0.4], somme: 0.54, resultat: 0.54 });
  });
  it('une somme négative donne 0', () => {
    expect(calculer(reglage([1, -1], [0.5, 0.2], [0, 1]))).toEqual({ produits: [-1, 0.1, 0], somme: -0.9, resultat: 0 });
  });
  it('n’affiche jamais −0, ni les erreurs d’arrondi de l’ordinateur', () => {
    const { produits, somme } = calculer(reglage([0, -0.5], [0.1, 0.1], [0.2, 0.1]));
    expect(Object.is(produits[0], 0)).toBe(true);
    expect(somme).toBe(0.03);
  });
  it('le départ montre un résultat positif, avec un poids négatif', () => {
    expect(calculer(DEPART).resultat).toBeGreaterThan(0.2);
    expect(DEPART.some((e) => e.poids < 0)).toBe(true);
  });
  it('au plus fort, la somme vaut le nombre d’entrées', () => {
    expect(calculer(DEPART.map(() => ({ valeur: BORNES.valeur.max, poids: BORNES.poids.max }))).somme).toBe(DEPART.length);
  });
});

describe('réglage du neurone artificiel', () => {
  it('change une seule valeur, sans toucher au réglage d’avant', () => {
    const avant = ecrire(DEPART);
    const apres = changer(DEPART, 1, 'poids', -0.30000000000000004);
    expect(apres).toEqual([DEPART[0], { valeur: 0.5, poids: -0.3 }, DEPART[2]]);
    expect(ecrire(DEPART)).toBe(avant);
  });
  it('reste dans ses bornes', () => {
    expect(changer(DEPART, 0, 'valeur', -4)[0]?.valeur).toBe(0);
    expect(changer(DEPART, 0, 'poids', 9)[0]?.poids).toBe(1);
  });
  it('se relit exactement après avoir été écrit', () => {
    for (let p = BORNES.poids.min; p <= BORNES.poids.max; p += PAS) {
      const r = changer(changer(DEPART, 2, 'poids', p), 0, 'valeur', Math.abs(p));
      expect(lire(ecrire(r))).toEqual(r);
    }
  });
  it.each(['', 'forte', '1 1', '0.8 0.9 0.5 0.4 0.6', '2 0 0 0 0 0', '0 -3 0 0 0 0', '0 0 0 0 0 x', '0 0 0 0 0 0 0'])('un texte inattendu (« %s ») rend le départ', (texte) => {
    expect(lire(texte)).toEqual(DEPART);
  });
});
