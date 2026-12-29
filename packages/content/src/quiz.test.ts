import { describe, expect, it } from 'vitest';
import { LANGUES } from './langues';
import { lireQuiz, quizPour, type FicheQuestion } from './quiz';

const toutes = lireQuiz();
const [premiere] = toutes;
if (!premiere) throw new Error('Aucune question');
const avec = (changement: object): unknown => [{ ...premiere, ...changement }];
const fr = (changement: object): unknown => avec({ textes: { ...premiere.textes, fr: { ...premiere.textes.fr, ...changement } } });
const personne = { nom: 'Une personne', specialite: 'neurosciences', date: '2026-12-29' };
const publiee = (q: FicheQuestion): unknown => ({ ...q, textes: Object.fromEntries(Object.entries(q.textes).map(([l, t]) => [l, { ...t, statut: 'publie', relecture: personne }])) });
const mots = (t: string): number => t.split(/\s+/).length;

describe('le quiz', () => {
  it.each(LANGUES)('pose trois questions par vue en « %s », dont une au moins sur l’IA', (langue) => {
    const liste = quizPour(langue, 'preversion');
    for (const scene of ['cerveau', 'cortex', 'neurone', 'synapse', 'canaux']) {
      const siennes = liste.filter((q) => q.scene === scene);
      expect(siennes).toHaveLength(3);
      expect(siennes.some((q) => 'comparaison' in q.vers)).toBe(true);
    }
    expect(liste).toHaveLength(15);
  });
  it('la bonne réponse change de place : on ne la devine pas', () => {
    expect([0, 1, 2].map((place) => toutes.filter((q) => q.juste === place).length)).toEqual([5, 5, 5]);
    for (const langue of LANGUES) {
      const plusLongue = quizPour(langue, 'preversion').filter((q) => q.choix.every((c, i) => i === q.juste || mots(c) < mots(q.choix[q.juste] ?? '')));
      expect(plusLongue.length, langue).toBeLessThanOrEqual(8);
    }
  });
  it('un brouillon ou une traduction en retard ne passe jamais en ligne', () => {
    expect(() => quizPour('fr', 'en-ligne')).toThrow(/pas publiée/);
    const relu = lireQuiz([publiee(premiere)]);
    expect(quizPour('ht', 'en-ligne', relu)).toHaveLength(1);
    expect(() => quizPour('ht', 'en-ligne', relu.map((q) => ({ ...q, revision: q.revision + 1 })))).toThrow(/pas publiée/);
  });
  it('refuse une question trop longue, un nombre de réponses différent, deux réponses identiques ou un doublon', () => {
    expect(() => lireQuiz(fr({ question: 'mot '.repeat(21) }))).toThrow(/20 mots/);
    expect(() => lireQuiz(fr({ explication: 'mot '.repeat(41) }))).toThrow(/40 mots/);
    expect(() => lireQuiz(fr({ choix: ['Un', 'Deux'] }))).toThrow();
    expect(() => lireQuiz(fr({ choix: ['Un', 'Un', 'Deux'] }))).toThrow(/différentes/);
    expect(() => lireQuiz(fr({ statut: 'publie' }))).toThrow(/relu/);
    expect(() => lireQuiz(avec({ juste: 3 }))).toThrow();
    expect(() => lireQuiz(avec({ vers: {} }))).toThrow();
    expect(() => lireQuiz([premiere, premiere])).toThrow(/même identifiant/);
    expect(() => lireQuiz(avec({ textes: { ...premiere.textes, en: { ...premiere.textes.en, revisionTraduite: 2 } } }))).toThrow(/avance/);
  });
});
