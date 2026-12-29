'use client';
// Le neurone artificiel réglé par le visiteur. Sa carte ne reste ouverte que sur l'affichage où il l'a ouverte.
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Moteur } from '@neuromiwa/engine';
import { DEPART, ecrire, type Reglage } from '@neuromiwa/scenes/calcul';

export interface ReglageIA {
  readonly reglage: Reglage;
  readonly regler: (reglage: Reglage) => void;
  readonly ouvert: boolean;
  readonly bouton: RefObject<HTMLButtonElement | null>;
  readonly ouvrir: (affichage: string) => void;
  readonly fermer: () => void;
}

export function useReglageIA(moteur: Moteur | null, affiche: string, possible: boolean): ReglageIA {
  const [reglage, regler] = useState<Reglage>(DEPART);
  const [pour, setPour] = useState<string | null>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const ouvert = possible && pour === affiche;
  useEffect(() => { moteur?.regler('neurone', ecrire(reglage)); }, [moteur, reglage]);
  useEffect(() => { setPour((voulu) => (voulu === affiche ? voulu : null)); }, [affiche]);
  useEffect(() => { if (ouvert) moteur?.regarder('depart'); }, [moteur, ouvert]); // de là, toutes les entrées sont du côté de l'IA
  const fermer = useCallback(() => { setPour(null); }, []);
  const etaitOuvert = useRef(false);
  useEffect(() => { // le clavier était dans la carte : il revient au bouton qui l'ouvre
    if (etaitOuvert.current && !ouvert && document.activeElement === document.body) bouton.current?.focus({ preventScroll: true });
    etaitOuvert.current = ouvert;
  }, [ouvert]);
  return { reglage, regler, ouvert, bouton, ouvrir: setPour, fermer };
}
