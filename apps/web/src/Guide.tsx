'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { remplir } from './navigation';
import type { Navigation } from './textes/navigation';
import type { Guide as EtatGuide } from './useGuide';

interface Proprietes { readonly guide: EtatGuide; readonly textes: Navigation['guide']; readonly noms: Readonly<Record<string, string>>; readonly tactile: boolean; readonly parIcone: boolean }

// Refermer le guide ne fait pas perdre sa place au clavier : elle revient aux boutons de la visite.
const rendreLeClavier = (): void => {
  requestAnimationFrame(() => { if (document.activeElement === document.body) document.querySelector<HTMLElement>('.commandes')?.focus({ preventScroll: true }); });
};

// Une étape à la fois, au-dessus des boutons : le modèle reste visible, et le visiteur essaie pour de vrai.
export function Guide({ guide, textes, noms, tactile, parIcone }: Proprietes): ReactNode {
  const boite = useRef<HTMLElement>(null);
  useEffect(() => { // la fenêtre d'aide se referme d'abord et rend le clavier au bouton « Menu »
    const image = requestAnimationFrame(() => { boite.current?.focus({ preventScroll: true }); });
    return () => { cancelAnimationFrame(image); rendreLeClavier(); };
  }, []);
  if (!guide.etape) return null;
  const fin = guide.etape === 'fin';
  return (
    <section className="guide" ref={boite} tabIndex={-1} aria-label={textes.titre}>
      {fin ? null : <div className="guide-rang"><p>{remplir(textes.rang, { n: guide.numero, total: guide.total })}</p><p className="guide-fait" role="status">{guide.faite ? textes.fait : ''}</p></div>}
      <p aria-live="polite">{remplir(textes.etapes[guide.etape][tactile ? 'doigt' : 'souris'], noms)}{guide.etape === 'partie' && parIcone ? ` ${textes.icone}` : ''}</p>
      <div className="guide-boutons">
        <button type="button" className="principal" onClick={guide.avancer}>{fin ? textes.terminer : textes.suivant}</button>
        {fin ? null : <button type="button" onClick={guide.quitter}>{textes.quitter}</button>}
      </div>
    </section>
  );
}

// À la première visite seulement : une ligne, jamais une carte ouverte d'office.
export function InvitationGuide({ surSuivre, surMasquer, textes }: { readonly surSuivre: () => void; readonly surMasquer: () => void; readonly textes: Navigation['guide'] }): ReactNode {
  useEffect(() => rendreLeClavier, []);
  return (
    <div className="invitation">
      <button type="button" onClick={surSuivre}>{textes.invitation}</button>
      <button type="button" className="fermer" aria-label={textes.masquer} onClick={surMasquer}>×</button>
    </div>
  );
}
