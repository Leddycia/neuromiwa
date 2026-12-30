'use client';
// Suit le visiteur dans le cerveau. Le point est déplacé à chaque image sans passer par React ; seul un changement de partie redessine la page.
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Moteur } from '@neuromiwa/engine';
import { surLeDessin } from '@neuromiwa/scenes/situation';

export function useSituation(moteur: Moteur | null, scene: string): { readonly partie: string | null; readonly visiteur: RefObject<SVGGElement | null> } {
  const visiteur = useRef<SVGGElement>(null);
  const [partie, setPartie] = useState<string | null>(null);
  useEffect(() => {
    if (!moteur) return;
    const point = visiteur; // le même élément d'une vue à l'autre : en partant, il est rendu à sa place
    let connue: string | null = null;
    const arreter = moteur.situer((situation) => {
      const nouvelle = situation?.partie ?? null;
      if (nouvelle !== connue) { connue = nouvelle; setPartie(nouvelle); }
      if (!situation || !point.current) return;
      const { u, v } = surLeDessin(situation.place);
      const voulue = `translate(${u.toFixed(1)}px, ${v.toFixed(1)}px)`;
      if (point.current.style.transform !== voulue) point.current.style.transform = voulue;
    });
    return () => { arreter(); setPartie(null); point.current?.style.removeProperty('transform'); };
  }, [moteur, scene]);
  return { partie, visiteur };
}
