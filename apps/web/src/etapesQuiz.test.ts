import { describe, expect, it } from 'vitest';
import { LANGUES, quizPour } from '@neuromiwa/content';
import { mondesPour } from './mondes';
import { ECHELLES } from './navigation';
import { adresseReponse, compter, manquante, questionsDe, vueSuivante } from './etapesQuiz';
import { TEXTES } from './textes';

const questions = quizPour('fr', 'preversion');
const ids = (scene: string): readonly string[] => questionsDe(questions, scene).map((q) => q.id);
const toutes = questions.map((q) => q.id);

describe('le quiz dans la visite', () => {
  it.each(LANGUES)('%s : chaque réponse se lit dans une carte ou une comparaison de sa vue', (langue) => {
    const mondes = mondesPour('cerveau', langue, 'preversion');
    for (const q of quizPour(langue, 'preversion')) {
      const monde = mondes[q.scene];
      const connus = 'partie' in q.vers ? monde?.fiches.map((f) => f.id) : monde?.comparaisons.map((c) => c.id);
      expect(connus, q.id).toContain('partie' in q.vers ? q.vers.partie : q.vers.comparaison);
    }
  });
  it('l’adresse de la réponse mène à la carte, ou à la bonne comparaison', () => {
    const adresseDe = (id: string): string => { const q = questions.find((x) => x.id === id); if (!q) throw new Error(id); return adresseReponse('ht', q); };
    expect(adresseDe('seuil')).toBe('/ht/neurone/corps-cellulaire/');
    expect(adresseDe('attention')).toBe('/ht/cerveau/#miroir-attention');
  });
  it('compte les bonnes réponses, sans tenir compte d’un identifiant inconnu', () => {
    expect(compter(questionsDe(questions, 'neurone'), [])).toBe(0);
    expect(compter(questionsDe(questions, 'neurone'), ['seuil', 'retiree', 'fente'])).toBe(1);
    expect(compter(questions, toutes)).toBe(15);
  });
  it('reprend à la première question sans bonne réponse, ou au début si tout est juste', () => {
    const siennes = questionsDe(questions, 'cortex');
    expect(manquante(siennes, [])).toBe(0);
    expect(manquante(siennes, ids('cortex').slice(0, 2))).toBe(2);
    expect(manquante(siennes, ids('cortex'))).toBe(0);
  });
  it('propose ensuite la prochaine vue où il manque une bonne réponse', () => {
    expect(vueSuivante(questions, ECHELLES, 'cerveau', ids('cerveau'))).toBe('cortex');
    expect(vueSuivante(questions, ECHELLES, 'cerveau', [...ids('cerveau'), ...ids('cortex')])).toBe('neurone');
    expect(vueSuivante(questions, ECHELLES, 'canaux', ids('canaux'))).toBe('cerveau'); // la dernière vue ramène à la première
    expect(vueSuivante(questions, ECHELLES, 'synapse', toutes.filter((id) => id !== 'fente'))).toBe('synapse'); // il ne reste que celle-ci
    expect(vueSuivante(questions, ECHELLES, 'synapse', toutes)).toBeNull();
  });
  it.each(LANGUES)('%s : les phrases du quiz gardent leurs emplacements', (langue) => {
    const t = TEXTES[langue].quiz;
    for (const phrase of [t.progres, t.question, t.total]) expect(phrase).toMatch(/\{n\}.*\{total\}/);
    expect(t.vueSuivante).toContain('{vue}');
    expect(t.faux).toContain('{reponse}');
  });
});
