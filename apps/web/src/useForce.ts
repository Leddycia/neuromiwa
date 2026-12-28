'use client';
// La force de la synapse, choisie par le visiteur. Son explication reste le temps de la lire, ou jusqu'à la prochaine impulsion.
import { useCallback, useEffect, useState } from 'react';
import { DEPART, type Force } from '@neuromiwa/scenes/force';

export interface ReglageForce {
  readonly force: Force;
  readonly annoncee: Force | null; // null : rien à expliquer
  readonly changer: (force: Force) => void;
  readonly oublier: () => void;
}
const LECTURE_MS = 10_000; // comme les explications de la scène

export function useForce(scene: string): ReglageForce {
  const [force, setForce] = useState<Force>(DEPART);
  const [annonce, setAnnonce] = useState<{ readonly force: Force } | null>(null); // un nouvel objet à chaque choix : la lecture repart de zéro
  const changer = useCallback((nouvelle: Force) => { setForce(nouvelle); setAnnonce({ force: nouvelle }); }, []);
  const oublier = useCallback(() => { setAnnonce(null); }, []);
  useEffect(() => { oublier(); }, [oublier, scene]); // l'explication ne suit pas le visiteur à une autre échelle ; la force, si
  useEffect(() => {
    if (!annonce) return;
    const minuteur = setTimeout(oublier, LECTURE_MS);
    return () => { clearTimeout(minuteur); };
  }, [annonce, oublier]);
  return { force, annoncee: annonce?.force ?? null, changer, oublier };
}
