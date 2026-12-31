// Le carré où chaque mangue a sa place : sa couleur vers la droite, sa souplesse vers le haut. Derrière, les réponses de l'IA.
import type { MouseEvent, ReactNode } from 'react';
import { partager, placer, type Etape, type Mangue, type Place } from '@neuromiwa/scenes/mangues';
import type { Textes } from './textes';

interface Proprietes {
  readonly textes: Textes['entrainer'];
  readonly neurone: Etape['neurone'];
  readonly mangues: readonly Mangue[];
  readonly place: Place; // la mangue à essayer
  readonly description: string;
  readonly surPlacer: (place: Place) => void;
}
const borner = (part: number): number => Math.round(100 * Math.min(Math.max(part, 0), 1)) / 100;

function Marque({ mangue }: { readonly mangue: Mangue }): ReactNode {
  const { x, y } = placer(mangue);
  return mangue.mure ? <circle className="mure" cx={x} cy={y} r="2.5" /> : <path className="verte" d={`M${x} ${y - 3.2}l3.2 3.2l-3.2 3.2l-3.2 -3.2Z`} />; // deux formes : la couleur ne suffit pas à tout le monde
}

export function PlanMangues({ textes, neurone, mangues, place, description, surPlacer }: Proprietes): ReactNode {
  const { mures, vertes, frontiere } = partager(neurone);
  const { x, y } = placer(place);
  const viser = (e: MouseEvent<HTMLElement>): void => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    surPlacer({ couleur: borner((e.clientX - left) / width), souplesse: borner(1 - (e.clientY - top) / height) });
  };
  // Au clavier, les deux curseurs « couleur » et « souplesse » déplacent la même mangue.
  return (
    <div className="mangues">
      <p className="mangues-axe" data-axe="souplesse" aria-hidden="true"><span>{textes.axes.dure}</span><span>{textes.axes.souple}</span></p>
      <div className="mangues-plan" onClick={viser}>
        <svg role="img" aria-label={description} viewBox="0 0 100 100">
          {mures ? <path className="zone" data-reponse="mure" d={mures} /> : null}
          {vertes ? <path className="zone" data-reponse="verte" d={vertes} /> : null}
          {frontiere ? <path className="frontiere" d={frontiere} /> : null}
          {mangues.map((m, i) => <Marque key={i} mangue={m} />)}
          <circle className="mienne" cx={x} cy={y} r="4.6" />
        </svg>
      </div>
      <p className="mangues-axe" data-axe="couleur" aria-hidden="true"><span>{textes.axes.verte}</span><span>{textes.axes.orange}</span></p>
    </div>
  );
}
