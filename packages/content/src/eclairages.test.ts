import { describe, expect, it } from 'vitest';
import { eclairagesPour, lireEclairages, type FicheEclairage } from './eclairages';
import { LANGUES } from './langues';

const [premier] = lireEclairages();
if (!premier) throw new Error('Aucun éclairage');
const avec = (changement: object): unknown => [{ ...premier, ...changement }];
const fr = (changement: object): unknown => avec({ textes: { ...premier.textes, fr: { ...premier.textes.fr, ...changement } } });
const personne = { nom: 'Une personne', specialite: 'neurosciences', date: '2026-12-26' };
const publie = (f: FicheEclairage): unknown => ({ ...f, textes: Object.fromEntries(Object.entries(f.textes).map(([l, t]) => [l, { ...t, statut: 'publie', relecture: personne }])) });

describe('les éclairages', () => {
  it.each(LANGUES)('se lisent au cerveau en « %s », avec leurs sources', (langue) => {
    const liste = eclairagesPour('cerveau', langue, 'preversion');
    expect(liste.map((e) => e.id)).toEqual(['femmes-et-hommes']);
    for (const e of liste) {
      expect([e.nom, e.phrase, e.detail, e.savoirPlus].every(Boolean)).toBe(true);
      expect(e.sources.map((s) => s.id)).toEqual(premier.sources);
      for (const s of e.sources) expect(s.lien).toMatch(/^https:\/\//);
    }
  });
  it('ne concernent que leur échelle', () => { expect(eclairagesPour('neurone', 'fr', 'preversion')).toEqual([]); });
  it('un brouillon ou une traduction en retard ne passe jamais en ligne', () => {
    expect(() => eclairagesPour('cerveau', 'fr', 'en-ligne')).toThrow(/pas publié/);
    const relu = lireEclairages([publie(premier)]);
    expect(eclairagesPour('cerveau', 'ht', 'en-ligne', relu)).toHaveLength(1);
    expect(() => eclairagesPour('cerveau', 'ht', 'en-ligne', relu.map((e) => ({ ...e, revision: e.revision + 1 })))).toThrow(/pas publié/);
  });
  it('refusent un texte trop long, publié sans relecteur, sans source, en double, ou une traduction en avance', () => {
    expect(() => lireEclairages(fr({ phrase: 'mot '.repeat(26) }))).toThrow(/25 mots/);
    expect(() => lireEclairages(fr({ savoirPlus: 'mot '.repeat(81) }))).toThrow(/80 mots/);
    expect(() => lireEclairages(fr({ statut: 'publie' }))).toThrow(/relu/);
    expect(() => lireEclairages(avec({ sources: [] }))).toThrow(/au moins une source/);
    expect(() => lireEclairages([premier, premier])).toThrow(/même identifiant/);
    expect(() => lireEclairages(avec({ textes: { ...premier.textes, en: { ...premier.textes.en, revisionTraduite: premier.revision + 1 } } }))).toThrow(/avance/);
    expect(() => eclairagesPour('cerveau', 'fr', 'preversion', lireEclairages(avec({ sources: ['S99999'] })))).toThrow(/Source inconnue/);
  });
});

// Règles du plan de construction, partie G : ce que le site n'écrit jamais sur les femmes et les hommes.
describe('femmes et hommes', () => {
  const fiche = lireEclairages().find((e) => e.id === 'femmes-et-hommes');
  const INTERDITS = /intelligen|entèlijan|aptitud|talent|doué|gifted|dimorph|inné|innate|cerveau (féminin|masculin)|(female|male) brain\b|rose|pink|aucune différence|no difference|dans une case|one category|nan yon kategori/i;
  it.each(LANGUES)('en « %s », dit l’écart moyen, le recouvrement, et rien d’interdit', (langue) => {
    const t = fiche?.textes[langue];
    expect(t?.phrase).toMatch(/11\s?%/);
    expect(t?.phrase).toMatch(/recouvrent|overlap|menm gwosè/);
    expect([t?.nom, t?.phrase, t?.detail, t?.savoirPlus].join(' ')).not.toMatch(INTERDITS);
  });
  it('rappelle que le cerveau du site est celui d’une seule femme, source à l’appui', () => {
    for (const l of LANGUES) expect(fiche?.textes[l].savoirPlus).toContain('58');
    expect(fiche?.sources).toContain('S34');
  });
});
