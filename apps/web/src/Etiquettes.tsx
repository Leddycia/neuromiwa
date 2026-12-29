'use client';
// Les noms des entrées et du résultat, écrits à côté de leur boule dans la 3D. La carte dit la même chose au lecteur d'écran.
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import type { Moteur } from '@neuromiwa/engine';

export interface Etiquette { readonly id: string; readonly nom: string }
interface Proprietes { readonly moteur: Moteur; readonly etiquettes: readonly Etiquette[]; readonly part: RefObject<number> } // part : place du miroir, de 0 à 1

export function Etiquettes({ moteur, etiquettes, part }: Proprietes): ReactNode {
  const cadre = useRef<HTMLDivElement>(null);
  useEffect(() => moteur.suivre(etiquettes.map(({ id }) => ({ id, face: 'machine' })), (places) => {
    cadre.current?.querySelectorAll('span').forEach((nom, i) => {
      const place = places[i];
      nom.style.visibility = place && place.x > part.current ? 'visible' : 'hidden'; // du côté du cerveau, la boule est cachée : son nom aussi
      if (place) nom.style.transform = `translate(calc(${(place.x * 100).toFixed(2)}cqw - 50%), calc(${(place.y * 100).toFixed(2)}cqh - 100% - 3px))`;
    });
  }), [etiquettes, moteur, part]);
  return <div className="etiquettes" ref={cadre} aria-hidden="true">{etiquettes.map(({ id, nom }) => <span key={id}>{nom}</span>)}</div>;
}
