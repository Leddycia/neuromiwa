'use client';
// L'entrée sans 3D : les mêmes couches et les mêmes textes, une image à la fois, au rythme du visiteur.
import { useEffect, useState } from 'react';
import type { Couche } from '@neuromiwa/content';

export interface EntreeFixe { readonly couche: Couche; readonly derniere: boolean; readonly avancer: () => void }

export function useEntreeFixe(couches: readonly Couche[], enCours: boolean, finir: () => void): EntreeFixe | null {
  const [rang, setRang] = useState(0);
  useEffect(() => { if (!enCours) setRang(0); }, [enCours]); // la revoir repart de la peau
  const couche = couches[rang];
  if (!enCours || !couche) return null;
  const derniere = rang === couches.length - 1;
  return { couche, derniere, avancer: derniere ? finir : () => { setRang(rang + 1); } };
}
