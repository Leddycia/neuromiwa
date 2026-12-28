'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';

export interface ProprietesPanneau { readonly titre: string; readonly fermer: string; readonly ouvert: boolean; readonly surFermer: () => void; readonly children: ReactNode }

// Fenêtre de réglages : l'élément <dialog> du navigateur gère seul le clavier et la touche Échap.
// Le titre et la croix restent en place pendant que le reste défile.
export function Panneau({ titre, fermer, ouvert, surFermer, children }: ProprietesPanneau): ReactNode {
  const boite = useRef<HTMLDialogElement>(null);
  const nom = useId(); // une page peut avoir plusieurs fenêtres
  useEffect(() => {
    if (ouvert) boite.current?.showModal(); else boite.current?.close();
  }, [ouvert]);
  return (
    <dialog ref={boite} className="panneau" aria-labelledby={nom} onClose={surFermer}>
      <div className="panneau-tete">
        <h2 id={nom}>{titre}</h2>
        <button type="button" className="fermer" aria-label={fermer} onClick={surFermer}>×</button>
      </div>
      <div className="panneau-corps">{children}</div>
    </dialog>
  );
}
