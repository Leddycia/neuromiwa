import { describe, expect, it } from 'vitest';
import { apprendre, corriger, erreurMoyenne, repondre, sommer, type Exemple, type NeuroneAEntrainer } from './apprentissage';

const DEPART: NeuroneAEntrainer = { poids: [-1, -2], biais: 1 };
const EXEMPLES: readonly Exemple[] = [{ entrees: [0.2, 0.1], bonne: 0 }, { entrees: [0.9, 0.4], bonne: 1 }, { entrees: [0.5, 0.8], bonne: 1 }];
// Un tirage qui se répète d'un essai à l'autre.
function* tirer(graine: number): Generator<number, never> { for (let n = graine; ;) { n = (n * 48_271) % 2_147_483_647; yield n / 2_147_483_647; } }

describe('réponse d’un neurone à entraîner', () => {
  it('additionne les entrées pesées et le biais, puis ramène la somme entre 0 et 1', () => {
    expect(sommer({ poids: [2, -3], biais: 0.5 }, [1, 0.5])).toBeCloseTo(1, 12);
    expect(repondre({ poids: [0, 0], biais: 0 }, [0.3, 0.9])).toBe(0.5);
    expect(repondre({ poids: [2, -3], biais: 0.5 }, [1, 0.5])).toBeCloseTo(1 / (1 + Math.exp(-1)), 12);
  });
  it('refuse un nombre d’entrées qui ne correspond pas aux poids', () => {
    expect(() => repondre(DEPART, [1])).toThrow('2 entrées attendues');
  });
});

describe('erreur moyenne', () => {
  it('vaut le logarithme de 2 quand le neurone hésite partout', () => { expect(erreurMoyenne({ poids: [0, 0], biais: 0 }, EXEMPLES)).toBeCloseTo(Math.LN2, 12); });
  it('reste un nombre même quand la réponse est très loin de la bonne', () => {
    expect(erreurMoyenne({ poids: [0, 0], biais: 5000 }, [{ entrees: [0, 0], bonne: 0 }])).toBeCloseTo(5000, 6);
    expect(erreurMoyenne({ poids: [0, 0], biais: 5000 }, [{ entrees: [0, 0], bonne: 1 }])).toBe(0);
  });
  it('sans exemple, on le dit', () => { expect(() => erreurMoyenne(DEPART, [])).toThrow('exemple'); });
});

describe('correction', () => {
  it('suit la pente de l’erreur, mesurée à part en déplaçant un peu chaque nombre', () => {
    const [pas, ecart] = [0.5, 1e-6];
    const pente = (bouger: (e: number) => NeuroneAEntrainer): number => (erreurMoyenne(bouger(ecart), EXEMPLES) - erreurMoyenne(bouger(-ecart), EXEMPLES)) / (2 * ecart);
    const [a = 0, b = 0] = DEPART.poids;
    const attendu = [a - pas * pente((e) => ({ ...DEPART, poids: [a + e, b] })), b - pas * pente((e) => ({ ...DEPART, poids: [a, b + e] })), DEPART.biais - pas * pente((e) => ({ ...DEPART, biais: DEPART.biais + e }))];
    const apres = corriger(DEPART, EXEMPLES, pas);
    [...apres.poids, apres.biais].forEach((v, i) => { expect(v).toBeCloseTo(attendu[i] ?? NaN, 8); });
  });
  it('ne modifie pas le neurone reçu', () => {
    const avant = structuredClone(DEPART);
    corriger(DEPART, EXEMPLES, 2);
    expect(DEPART).toEqual(avant);
  });
  it('avec un pas de 2 et des entrées entre 0 et 1, l’erreur ne remonte jamais', () => {
    const hasard = tirer(7);
    for (let essai = 0; essai < 40; essai += 1) {
      const exemples = Array.from({ length: 1 + (essai % 12) }, (): Exemple => ({ entrees: [hasard.next().value, hasard.next().value], bonne: hasard.next().value > 0.5 ? 1 : 0 }));
      const erreurs = apprendre(DEPART, exemples, 2, 200).map((n) => erreurMoyenne(n, exemples));
      erreurs.slice(1).forEach((e, i) => { expect(e).toBeLessThanOrEqual((erreurs[i] ?? 0) + 1e-12); });
    }
  });
});

describe('entraînement', () => {
  it('garde le neurone de départ, puis un neurone par correction', () => {
    const suite = apprendre(DEPART, EXEMPLES, 2, 3);
    expect(suite).toHaveLength(4);
    expect(suite[0]).toEqual(DEPART);
    expect(suite[2]).toEqual(corriger(corriger(DEPART, EXEMPLES, 2), EXEMPLES, 2));
  });
});
