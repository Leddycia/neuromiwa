// « Vous êtes ici » : un petit cerveau où s'allume l'endroit montré. Il ne se touche pas : le doigt passe au travers et tourne le modèle.
import type { ReactNode, RefObject } from 'react';
import { CADRE, zoneDe } from '@neuromiwa/scenes/situation';

const IMAGE = '/3d/situation-v1/cerveau.webp'; // préparée par scripts/preparer.mjs

export interface Place { readonly partie: string; readonly nom: string; readonly point: 'vif' | 'fixe' | 'aucun' } // vif : il suit le visiteur ; fixe : au milieu de la zone ; aucun : l'endroit précis n'est pas connu
interface Proprietes { readonly place: Place; readonly titre: string; readonly calme: boolean; readonly visiteur: RefObject<SVGGElement | null> }

export function Ici({ place: { partie, nom, point }, titre, calme, visiteur }: Proprietes): ReactNode {
  const { gauche, haut, largeur, hauteur } = CADRE;
  const { trace, milieu } = zoneDe(partie);
  return (
    <div className="ici" data-point={point} data-calme={calme}>
      <svg viewBox={`${gauche} ${haut} ${largeur} ${hauteur}`} aria-hidden="true">
        <image href={IMAGE} x={gauche} y={haut} width={largeur} height={hauteur} />
        <path d={trace} />
        <g ref={visiteur} transform={point === 'fixe' ? `translate(${milieu.u} ${milieu.v})` : undefined}>{/* un attribut, pas un style : la protection du site refuse les styles écrits dans la page */}<circle className="ici-onde" r="7" /><circle r="7" /></g>
      </svg>
      <p>{titre} <strong>{nom}</strong></p>
    </div>
  );
}
