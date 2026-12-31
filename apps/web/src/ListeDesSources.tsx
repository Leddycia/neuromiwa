// La liste complète des sources : un volet par sujet, fermé au départ, lisible sans script.
import type { ReactNode } from 'react';
import type { Langue } from '@neuromiwa/content/langues';
import { sourcesParTheme } from './sources';
import { PAGES } from './textes/pages';

export function ListeDesSources({ langue }: { readonly langue: Langue }): ReactNode {
  const { titre, phrase, themes } = PAGES[langue].projet.sources;
  return (
    <section className="toutes-sources">
      <h2>{titre}</h2>
      <p>{phrase}</p>
      {sourcesParTheme().map(({ theme, sources }) => (
        <details key={theme}>
          <summary>{`${themes[theme]} (${sources.length})`}</summary>
          <ul className="references">
            {sources.map((s) => <li key={s.id}><a href={s.lien} lang={s.langue}>{s.titre}</a><span>{s.texte}</span></li>)}
          </ul>
        </details>
      ))}
    </section>
  );
}
