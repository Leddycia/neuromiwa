'use client';
import type { ReactNode } from 'react';
import { Panneau } from '@neuromiwa/ui';
import { Contenu } from './Contenu';
import type { Textes } from './textes';
import type { Navigation } from './textes/navigation';
import type { Page } from './textes/pages';

interface Proprietes {
  readonly textes: Textes; readonly nav: Navigation; readonly aide: Page; readonly noms: Readonly<Record<string, string>>;
  readonly ouvert: boolean; readonly surFermer: () => void; readonly surGuide: () => void;
}

// La page d'aide, sans quitter la visite.
export function PanneauAide({ textes, nav, aide, noms, ouvert, surFermer, surGuide }: Proprietes): ReactNode {
  return (
    <Panneau titre={nav.pages.aide} fermer={textes.boutons.fermer} ouvert={ouvert} surFermer={surFermer}>
      <p><button type="button" className="principal" onClick={surGuide}>{nav.guide.suivre}</button></p>
      <Contenu sections={aide.sections} noms={noms} Titre="h3" />
    </Panneau>
  );
}
