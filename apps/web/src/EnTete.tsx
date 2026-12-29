import type { MouseEvent, ReactNode } from 'react';
import type { Langue } from '@neuromiwa/content/langues';
import { adresse } from './adresses';
import { ChoixLangue } from './ChoixLangue';
import { FilAriane } from './FilAriane';
import type { Miette } from './navigation';
import type { Textes } from './textes';
import type { Navigation } from './textes/navigation';

interface Proprietes {
  readonly langue: Langue;
  readonly textes: Textes;
  readonly nav: Navigation;
  readonly chemin: string;
  readonly miettes?: readonly Miette[] | undefined; // absentes : l'accueil
  readonly surMonter?: (() => void) | undefined;
  readonly titre?: string;
  readonly lieu?: string;
  readonly surQuiz?: (e: MouseEvent) => void; // absent : le lien ouvre la page du quiz
  readonly surAide?: (e: MouseEvent) => void; // idem pour l'aide
  readonly surReglages: () => void;
}

// Le même en-tête partout : le logo, le chemin, puis le quiz, l'aide et les réglages, toujours dans cet ordre.
export function EnTete({ langue, textes, nav, chemin, miettes, surMonter, titre, lieu, surQuiz, surAide, surReglages }: Proprietes): ReactNode {
  const [quiz, aide] = [adresse(langue, 'quiz'), adresse(langue, 'aide')];
  return (
    <header className="entete">
      <a className="marque" href={adresse(langue)}>
        <picture>
          <source media="(max-width: 389px)" srcSet="/symbole.svg" width={30} height={30} />
          <img src="/logo.svg" alt="Neuromiwa" width={158} height={26} />
        </picture>
      </a>
      {miettes ? <FilAriane nom={nav.fil} miettes={miettes} surMonter={surMonter} /> : null}
      {titre ? <h1>{titre}</h1> : null}
      {lieu === undefined ? null : <p role="status">{lieu}</p>}
      <div className="outils">
        <noscript><ChoixLangue langue={langue} titre={textes.langues} chemin={chemin} /></noscript>{/* avec le script, la langue est dans les Réglages */}
        {chemin === quiz ? null : <a className="bouton versQuiz" href={quiz} onClick={surQuiz}>{nav.pages.quiz}</a>}
        {chemin === aide ? null : <a className="bouton versAide" href={aide} onClick={surAide}>{nav.pages.aide}</a>}
        <button type="button" onClick={surReglages}>{textes.boutons.reglages}</button>
      </div>
    </header>
  );
}
