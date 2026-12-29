import { describe, expect, it } from 'vitest';
import { eclairagesPour, lireGroupes, type Groupes } from './index';

const { axe, etudes } = lireGroupes();
const modifier = (changer: (g: Groupes) => unknown): unknown => changer(structuredClone(lireGroupes()));

describe('volumes des deux groupes', () => {
  it('ne contient que des groupes : aucune liste de personnes, aucun autre renseignement', () => {
    expect(etudes.map((e) => [e.id, e.ages, e.femmes.nombre + e.femmes.ecartes, e.hommes.nombre + e.hommes.ecartes])).toEqual([['jeunes', [19, 26], 483, 445], ['tous-ages', [21, 89], 287, 177]]);
    expect(() => lireGroupes(modifier((g) => ({ ...g, personnes: [] })))).toThrow();
    expect(() => lireGroupes(modifier((g) => ({ ...g, etudes: g.etudes.map((e) => ({ ...e, femmes: { ...e.femmes, nombre: 40 } })) })))).toThrow();
  });
  it('refuse des pourcentages qui redescendent et une courbe trop courte', () => {
    expect(() => lireGroupes(modifier((g) => ({ ...g, etudes: g.etudes.map((e) => ({ ...e, hommes: { ...e.hommes, dessous: e.hommes.dessous.toReversed() } })) })))).toThrow(/redescendent/);
    expect(() => lireGroupes(modifier((g) => ({ ...g, etudes: g.etudes.map((e) => ({ ...e, hommes: { ...e.hommes, forme: e.hommes.forme.slice(1) } })) })))).toThrow(/pas de l’axe/);
  });
  it.each(etudes.map((e) => [e.id, e] as const))('%s : un écart proche du chiffre de la carte, et un large recouvrement', (_, e) => {
    expect(Math.abs(e.ecart - 11)).toBeLessThan(2); // la carte dit « environ 11 % »
    expect(e.recouvrement).toBeGreaterThan(40);
    for (const g of [e.femmes, e.hommes]) expect(Math.abs(axe.debut + axe.pas * g.forme.indexOf(Math.max(...g.forme)) - g.moyenne)).toBeLessThan(40); // la courbe culmine près de la moyenne
  });
  it('arrive avec la carte, ses deux études citées', () => {
    const [carte] = eclairagesPour('cerveau', 'fr', 'preversion');
    expect(carte?.graphique?.sources.map((s) => s.id)).toEqual(['S134', 'S156']);
    expect(carte?.graphique?.groupes.etudes).toHaveLength(2);
  });
});
