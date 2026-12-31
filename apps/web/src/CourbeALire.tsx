'use client';
// Une courbe que l'on lit au doigt, à la souris ou au clavier : son tracé, ses repères et la valeur visée.
import type { PointerEvent, ReactNode, Ref } from 'react';

export interface Graduation { readonly texte: string; readonly hauteur: number } // hauteur : en %, 0 en haut
interface Proprietes {
  readonly ref?: Ref<HTMLDivElement>;
  readonly trace: string; // dans un carré de 100 unités de côté
  readonly lecture: number; // change quand la courbe doit se redessiner de gauche à droite
  readonly graduations: readonly Graduation[];
  readonly repere: { readonly x: number; readonly y: number } | null; // la valeur lue, en %
  readonly crans: number; // le nombre d'instants à lire
  readonly nom: string;
  readonly phrase: string;
  readonly surViser: (part: number | null) => void; // de 0 à gauche à 1 à droite
  readonly children?: ReactNode;
}

export function CourbeALire({ ref, trace, lecture, graduations, repere, crans, nom, phrase, surViser, children }: Proprietes): ReactNode {
  const suivre = (e: PointerEvent<HTMLElement>): void => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    surViser((e.clientX - left) / width);
  };
  // Les places sont des attributs SVG : la protection du site refuse tout style écrit dans la page.
  return (
    <div ref={ref} className="reglable-dessin" onPointerDown={suivre} onPointerMove={suivre} onPointerLeave={(e) => { if (e.pointerType === 'mouse') surViser(null); }}>
      <div className="reglable-tension">
        {/* Au clavier, un curseur invisible déplace le repère : la souris et le doigt passent à travers. */}
        <input type="range" min={0} max={crans} step={1} value={repere ? Math.round((repere.x / 100) * crans) : 0} aria-label={nom} aria-valuetext={phrase}
          onFocus={() => { if (!repere) surViser(0); }} onChange={(e) => { surViser(Number(e.target.value) / crans); }} />
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          {graduations.map((g) => <path key={g.texte} className="grille" d={`M0 ${g.hauteur}H100`} />)}
          <path key={lecture} className="tension" d={trace} />
        </svg>
        <svg aria-hidden="true">
          {graduations.map((g) => <text key={g.texte} x="-8" y={`${g.hauteur}%`} dy="4" textAnchor="end">{g.texte}</text>)}
          {repere ? <><line x1={`${repere.x}%`} x2={`${repere.x}%`} y1="0" y2="100%" /><circle cx={`${repere.x}%`} cy={`${repere.y}%`} r="5" /></> : null}
        </svg>
      </div>
      {children}
    </div>
  );
}
