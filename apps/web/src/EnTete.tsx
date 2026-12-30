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
  readonly miettes?: readonly Miette[] | undefined; // absentes : l'accueil, et les vues que la barre nomme déjà
  readonly surMonter?: (() => void) | undefined;
  readonly titre?: string;
  readonly lieu?: string;
  readonly ici?: ReactNode; // le repère « Vous êtes ici », dans une vue
  readonly surMenu: (e: MouseEvent) => void;
}

// Le même en-tête partout : le logo, qui ramène à l'accueil, et un seul bouton. Sans script, il mène au plan du site.
export function EnTete({ langue, textes, nav, chemin, miettes, surMonter, titre, lieu, ici, surMenu }: Proprietes): ReactNode {
  return (
    <header className="entete">
      <a className="marque" href={adresse(langue)}>
        <img src="/logo.svg" alt="Neuromiwa" width={158} height={26} />
      </a>
      {miettes ? <FilAriane nom={nav.fil} miettes={miettes} surMonter={surMonter} /> : null}
      {titre ? <h1 className="lu-seulement">{titre}</h1> : null}{/* la barre des vues le montre déjà */}
      {lieu === undefined ? null : <p role="status">{lieu}</p>}
      {ici}
      <div className="outils">
        <noscript><ChoixLangue langue={langue} titre={textes.langues} chemin={chemin} /></noscript>{/* avec le script, la langue est dans le menu */}
        <a className="bouton versMenu" href={adresse(langue, 'plan')} aria-haspopup="dialog" onClick={surMenu}>
          <svg viewBox="0 0 16 12" width="16" height="12" aria-hidden="true"><path d="M1 1h14M1 6h14M1 11h14" /></svg>{nav.menu}
        </a>
      </div>
    </header>
  );
}
