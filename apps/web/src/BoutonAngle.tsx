'use client';
import { useState, type ReactNode } from 'react';
import type { Vue } from '@neuromiwa/engine';
import type { Textes } from './textes';

const VUES = ['avant', 'droite', 'dessus', 'gauche', 'dessous'] as const satisfies readonly Vue[]; // chaque pression montre un côté bien différent

interface Proprietes { readonly textes: Textes; readonly surRegarder: (vue: Vue) => void }

// Un seul bouton fait le tour du modèle : c'est la façon de tourner au clavier, ou sans faire glisser.
export function BoutonAngle({ textes, surRegarder }: Proprietes): ReactNode {
  const [rang, setRang] = useState(-1);
  const vue = VUES[rang];
  const tourner = (): void => {
    const suivant = (rang + 1) % VUES.length;
    setRang(suivant);
    surRegarder(VUES[suivant] ?? 'avant');
  };
  return (
    <>
      <button type="button" className="versAngle" onClick={tourner}>{textes.boutons.angle}</button>
      <span className="lu-seulement" aria-live="polite">{vue ? textes.vues[vue] : ''}</span>
    </>
  );
}
