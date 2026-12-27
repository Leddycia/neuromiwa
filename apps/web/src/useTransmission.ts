'use client';
// Le geste de la synapse sans 3D : chaque appui montre une transmission, une image après l'autre.
import { useCallback, useEffect, useState } from 'react';
import { avancer, enCours, envoyer as suivant, ETAPE_MS, imageDe, lieuDe, NOMS, type Envoi } from '@neuromiwa/scenes/transmission';
import { chargerImages } from './ImageFixe';

export interface Transmission {
  readonly image: string | null; // null : la synapse est au repos
  readonly lieu: ReturnType<typeof lieuDe> | null; // les mêmes clés que la scène en 3D
  readonly envoyer: () => void;
}
const ATTENTE_MS = 6000; // au-delà, on n'attend plus les images : les explications avancent quand même

export function useTransmission(possible: boolean): Transmission {
  const [envoi, setEnvoi] = useState<Envoi | null>(null);
  const [pretes, setPretes] = useState(false);
  const envoyer = useCallback(() => { setEnvoi(suivant); }, []);
  useEffect(() => { if (!possible) setEnvoi(null); }, [possible]); // la 3D est là, ou l'échelle a changé
  const joue = enCours(envoi);
  useEffect(() => { // les images n'arrivent qu'au premier geste : la page reste légère pour qui ne l'essaie pas
    if (!joue || pretes) return;
    let utile = true;
    const continuer = (): void => { if (utile) setPretes(true); };
    const minuteur = setTimeout(continuer, ATTENTE_MS);
    chargerImages(NOMS).then(continuer, continuer);
    return () => { utile = false; clearTimeout(minuteur); };
  }, [joue, pretes]);
  useEffect(() => {
    if (!enCours(envoi) || !pretes) return;
    const minuteur = setTimeout(() => { setEnvoi((avant) => (avant ? avancer(avant) : avant)); }, ETAPE_MS);
    return () => { clearTimeout(minuteur); };
  }, [envoi, pretes]);
  return { image: imageDe(envoi), lieu: envoi ? lieuDe(envoi) : null, envoyer };
}
