'use client';
import type { ReactNode } from 'react';
import { Panneau } from '@neuromiwa/ui';
import { Quiz, type ProprietesQuiz } from './Quiz';
import type { Textes } from './textes';

interface Proprietes extends Omit<ProprietesQuiz, 'textes' | 'Titre'> { readonly textes: Textes; readonly ouvert: boolean; readonly surFermer: () => void }

// Le quiz, sans quitter la visite. Il commence par la vue où l'on est.
export function PanneauQuiz({ textes, ouvert, surFermer, ...quiz }: Proprietes): ReactNode {
  return (
    <Panneau titre={quiz.nav.pages.quiz} fermer={textes.boutons.fermer} ouvert={ouvert} surFermer={surFermer}>
      {ouvert ? <Quiz {...quiz} textes={textes.quiz} Titre="h3" /> : null}
    </Panneau>
  );
}
