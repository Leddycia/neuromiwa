'use client';
// Le geste du neurone sans 3D : chaque appui envoie une entrée, et la réponse avance en temps réel. Une seconde à l'écran vaut une milliseconde du neurone.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ajouterEntree, lieuDe, repondre, type Reponse, type Serie } from '@neuromiwa/scenes/essai';

export interface Essai {
  readonly serie: Serie | null; // null : rien n'a encore été envoyé
  readonly reponse: Reponse | null;
  readonly lieu: 'somme' | 'impulsion' | null; // les mêmes clés que la scène en 3D
  readonly envoyer: () => void;
}
export const horloge = (): number => performance.now() / 1000;

export function useEssai(possible: boolean): Essai {
  const [serie, setSerie] = useState<Serie | null>(null);
  const [instant, setInstant] = useState(0); // le dernier moment qui compte : une entrée envoyée, ou le seuil franchi
  const reponse = useMemo(() => (serie ? repondre(serie.departs) : null), [serie]);
  const envoyer = useCallback(() => {
    const maintenant = horloge();
    const suivante = ajouterEntree(serie, maintenant);
    setSerie(suivante);
    setInstant(maintenant - suivante.debut);
  }, [serie]);
  useEffect(() => { if (!possible) setSerie(null); }, [possible]); // la 3D est là, ou l'échelle a changé
  useEffect(() => {
    const impulsion = reponse?.impulsion ?? null;
    if (!serie || impulsion === null) return;
    const minuteur = setTimeout(() => { setInstant((avant) => Math.max(avant, impulsion)); }, Math.max(0, serie.debut + impulsion - horloge()) * 1000);
    return () => { clearTimeout(minuteur); };
  }, [serie, reponse]);
  return { serie, reponse, lieu: reponse ? lieuDe(reponse, instant) : null, envoyer };
}
