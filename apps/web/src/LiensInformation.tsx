import type { ReactNode } from 'react';
import type { Langue } from '@neuromiwa/content/langues';
import { adresse } from './adresses';
import { PAGES_EN_PIED, type PageInformation } from './navigation';
import type { Navigation } from './textes/navigation';

interface Proprietes { readonly langue: Langue; readonly nav: Navigation; readonly actuelle?: PageInformation | undefined }

// Le plan du site et les pages légales : en pied de page, ou au bas des réglages pendant la visite.
export function LiensInformation({ langue, nav, actuelle }: Proprietes): ReactNode {
  return (
    <nav className="liens" aria-label={nav.informations}>
      <ul>{PAGES_EN_PIED.map((p) => <li key={p}>{p === actuelle ? <span aria-current="page">{nav.pages[p]}</span> : <a href={adresse(langue, p)}>{nav.pages[p]}</a>}</li>)}</ul>
    </nav>
  );
}

export function PiedDePage(proprietes: Proprietes): ReactNode {
  return (
    <footer className="bas">
      <LiensInformation {...proprietes} />
      <p>{proprietes.nav.droits}</p>
    </footer>
  );
}
