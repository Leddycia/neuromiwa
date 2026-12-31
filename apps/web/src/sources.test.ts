import { describe, expect, it } from 'vitest';
import { lireSources } from '@neuromiwa/content';
import { LANGUES } from '@neuromiwa/content/langues';
import { sourcesParTheme } from './sources';
import { PAGES } from './textes/pages';

describe('les sources de la page « Projet et méthode »', () => {
  const groupes = sourcesParTheme();
  const toutes = groupes.flatMap((g) => g.sources);
  it('chaque source du registre y figure une fois', () => {
    expect(toutes.map((s) => s.id).toSorted()).toEqual(lireSources().map((s) => s.id).toSorted());
  });
  it('chacune ouvre une adresse et garde la langue de son titre', () => {
    for (const s of toutes) { expect(s.lien).toMatch(/^https?:\/\//); expect(LANGUES).toContain(s.langue); }
  });
  it('dans un sujet, elles suivent l’ordre des auteurs', () => {
    for (const { sources } of groupes) expect(sources.map((s) => s.texte)).toEqual(sources.map((s) => s.texte).toSorted((a, b) => a.localeCompare(b, 'en')));
  });
  it.each(LANGUES)('%s : chaque sujet est nommé', (langue) => {
    for (const { theme } of groupes) expect(PAGES[langue].projet.sources.themes[theme]).toBeTruthy();
  });
});
