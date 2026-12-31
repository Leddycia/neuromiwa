import { describe, expect, it } from 'vitest';
import reference from '../../../../calculs/apprentissage/reference.json';
import { ajouter, compterJustes, CORRECTIONS, DEPART, echelleDe, ecrireErreurs, entrainer, etapeA, EXEMPLES, hauteurDe, JEUX, MAX_EXEMPLES, NOUVELLES, partager, PAS, pencher, mureSelonLaRegle, type Etape, type Mangue } from './mangues';

const derniere = (etapes: readonly Etape[]): Etape => etapeA(etapes, CORRECTIONS);
const bilan = (mangues: readonly Mangue[], rang: number): readonly number[] => {
  const etape = etapeA(entrainer(mangues), rang);
  return [compterJustes(etape.neurone, mangues), compterJustes(etape.neurone, NOUVELLES)];
};

describe('les mangues de l’essai', () => {
  it('« justes » et « deux » suivent la règle ; « faux » a quatre réponses fausses', () => {
    const fausses = (m: readonly Mangue[]): number => m.filter((x) => x.mure !== mureSelonLaRegle(x)).length;
    expect(JEUX.map((j) => [EXEMPLES[j].length, fausses(EXEMPLES[j])])).toEqual([[12, 0], [2, 0], [12, 4]]);
  });
  it('les cent nouvelles suivent la règle, moitié mûres, et aucune n’a servi d’exemple', () => {
    expect([NOUVELLES.length, NOUVELLES.filter((m) => m.mure).length]).toEqual([100, 50]);
    expect(NOUVELLES.every((m) => m.mure === mureSelonLaRegle(m))).toBe(true);
    const places = new Set(NOUVELLES.map((m) => `${m.couleur} ${m.souplesse}`));
    expect(EXEMPLES.justes.filter((m) => places.has(`${m.couleur} ${m.souplesse}`))).toEqual([]);
  });
});

describe('ce que l’IA apprend', () => {
  it('au départ, elle se trompe souvent', () => { expect(JEUX.map((j) => bilan(EXEMPLES[j], 0))).toEqual([[4, 25], [0, 25], [6, 25]]); });
  it('après l’entraînement, tout dépend des exemples', () => { expect(JEUX.map((j) => bilan(EXEMPLES[j], CORRECTIONS))).toEqual([[12, 98], [2, 62], [9, 59]]); });
  it('avec douze exemples justes, elle trouve que la souplesse compte environ deux fois plus', () => {
    const [couleur = 0, souplesse = 0] = derniere(entrainer(EXEMPLES.justes)).neurone.poids;
    expect(souplesse / couleur).toBeGreaterThan(1.8);
    expect(souplesse / couleur).toBeLessThan(2.5);
  });
  it('avec deux exemples, elle retient surtout la couleur', () => {
    const [couleur = 0, souplesse = 0] = derniere(entrainer(EXEMPLES.deux)).neurone.poids;
    expect(couleur).toBeGreaterThan(10 * Math.abs(souplesse));
  });
  it('une correction qui n’existe pas est refusée', () => { expect(() => etapeA(entrainer(EXEMPLES.deux), CORRECTIONS + 1)).toThrow('inconnue'); });
  it('un exemple de plus change l’entraînement, dans la limite prévue', () => {
    const nouvelle: Mangue = { couleur: 0.5, souplesse: 0.5, mure: false };
    const plus = ajouter(EXEMPLES.deux, nouvelle);
    expect(plus).toEqual([...EXEMPLES.deux, nouvelle]);
    expect(derniere(entrainer(plus)).neurone).not.toEqual(derniere(entrainer(EXEMPLES.deux)).neurone);
    const pleine = Array.from({ length: MAX_EXEMPLES }, () => nouvelle);
    expect(ajouter(pleine, nouvelle)).toBe(pleine);
  });
  it('le même calcul, fait en Python, donne les mêmes nombres', () => {
    expect([reference.depart, reference.pas, reference.corrections]).toEqual([[...DEPART.poids, DEPART.biais], PAS, CORRECTIONS]);
    expect(reference.essais.map((e) => e.jeu)).toEqual(JEUX);
    for (const jeu of JEUX) {
      const essai = reference.essais.find((e) => e.jeu === jeu);
      const etapes = entrainer(EXEMPLES[jeu]);
      expect(essai?.exemples).toEqual(EXEMPLES[jeu].map((m) => [m.couleur, m.souplesse, m.mure ? 1 : 0]));
      expect(essai?.releves.length).toBeGreaterThan(5);
      for (const releve of essai?.releves ?? []) {
        const etape = etapeA(etapes, releve.correction);
        [...etape.neurone.poids, etape.neurone.biais].forEach((v, i) => { expect(v).toBeCloseTo(releve.nombres[i] ?? NaN, 9); });
        expect(etape.erreur).toBeCloseTo(releve.erreur, 9);
        expect([compterJustes(etape.neurone, EXEMPLES[jeu]), compterJustes(etape.neurone, NOUVELLES)]).toEqual([releve.justes, releve.nouvelles]);
      }
    }
  });
});

describe('la réponse à une mangue', () => {
  it('dit le groupe choisi et de combien elle penche pour lui, de 50 à 100 %', () => {
    const { neurone } = derniere(entrainer(EXEMPLES.justes));
    const [mure, verte] = [pencher(neurone, { couleur: 0.9, souplesse: 0.9 }), pencher(neurone, { couleur: 0.1, souplesse: 0.1 })];
    expect([mure.mure, verte.mure]).toEqual([true, false]);
    for (const r of [mure, verte]) { expect(r.part).toBeGreaterThan(0.9); expect(r.part).toBeLessThanOrEqual(1); }
    expect(pencher({ poids: [0, 0], biais: 0 }, { couleur: 0.5, souplesse: 0.5 })).toEqual({ mure: false, part: 0.5, somme: 0 });
  });
});

describe('le dessin', () => {
  const sommets = (d: string): readonly (readonly [number, number])[] => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);
  const aire = (d: string): number => { const s = sommets(d); return Math.abs(s.reduce((t, [x, y], i) => { const [x2, y2] = s[(i + 1) % s.length] ?? [0, 0]; return t + x * y2 - x2 * y; }, 0)) / 2; };
  it('partage le carré en deux zones, du bon côté, sans rien laisser', () => {
    for (const jeu of JEUX) for (const { neurone } of entrainer(EXEMPLES[jeu])) {
      const { mures, vertes } = partager(neurone);
      expect(aire(mures) + aire(vertes)).toBeCloseTo(10_000, 0);
      for (const [x, y] of [...sommets(mures), ...sommets(vertes)]) { expect(Math.min(x, y)).toBeGreaterThanOrEqual(0); expect(Math.max(x, y)).toBeLessThanOrEqual(100); }
    }
  });
  it('la zone mûre est celle où l’IA répond mûre', () => {
    // au-dessus de souplesse = 0,5 : la moitié haute du carré, où y descend de 50 à 0
    const { mures, frontiere } = partager({ poids: [0, 4], biais: -2 });
    expect(Math.max(...sommets(mures).map(([, y]) => y))).toBeCloseTo(50, 6);
    expect(aire(mures)).toBeCloseTo(5000, 6);
    expect(sommets(frontiere).map(([, y]) => y)).toEqual([50, 50]);
  });
  it('sans frontière dans le carré, une seule zone le remplit', () => {
    expect(partager({ poids: [1, 1], biais: 5 })).toMatchObject({ vertes: '', frontiere: '' });
    expect(partager({ poids: [1, 1], biais: -5 })).toMatchObject({ mures: '', frontiere: '' });
    expect(aire(partager({ poids: [1, 1], biais: 5 }).mures)).toBe(10_000);
  });
  it('la courbe de l’erreur tient dans son cadre et va du début à la fin, même avec les pires exemples', () => {
    const pires: readonly Mangue[] = [{ couleur: 1, souplesse: 1, mure: true }];
    for (const mangues of [...JEUX.map((j) => EXEMPLES[j]), pires]) {
      const etapes = entrainer(mangues);
      const points = sommets(ecrireErreurs(etapes));
      expect(points).toHaveLength(CORRECTIONS + 1);
      expect([points[0]?.[0], points.at(-1)?.[0]]).toEqual([0, 100]);
      for (const [, y] of points) { expect(y).toBeGreaterThan(0); expect(y).toBeLessThanOrEqual(100); }
      const { max, reperes } = echelleDe(etapes);
      expect(hauteurDe(0, max)).toBe(100);
      expect(reperes.every((r) => r < max)).toBe(true);
    }
    expect([echelleDe(entrainer(EXEMPLES.justes)).max, echelleDe(entrainer(pires)).max]).toEqual([1.2, 2.4]);
  });
});
