'use client';
// Le geste de la synapse sans 3D : chaque appui montre une transmission, une image après l'autre.
import { useCallback, useEffect, useState } from 'react';
import { avancer, enCours, envoyer as suivant, ETAPE_MS, imageDe, lieuDe, nomsDe, oublierFinie, reposDe, type Envoi } from '@neuromiwa/scenes/transmission';
import type { Force } from '@neuromiwa/scenes/force';
import { chargerImages } from './ImageFixe';

export interface Transmission {
  readonly image: string | null; // null : la synapse est au repos
  readonly repos: string | null; // la synapse au repos, avec cette force ; null : l'image générale la montre déjà
  readonly lieu: ReturnType<typeof lieuDe> | null; // les mêmes clés que la scène en 3D
  readonly envoyer: () => void;
}
const ATTENTE_MS = 6000; // au-delà, on n'attend plus les images : les explications avancent quand même

export function useTransmission(possible: boolean, force: Force): Transmission {
  const [envoi, setEnvoi] = useState<Envoi | null>(null);
  const [recues, setRecues] = useState<readonly Force[]>([]); // les forces dont les images sont là
  const pretes = recues.includes(force);
  const envoyer = useCallback(() => { setEnvoi(suivant); }, []);
  useEffect(() => { if (!possible) setEnvoi(null); }, [possible]); // la 3D est là, ou l'échelle a changé
  useEffect(() => { setEnvoi(oublierFinie); }, [force]); // sinon, son explication reviendrait après celle de la force
  const joue = enCours(envoi);
  useEffect(() => { // les images n'arrivent qu'au premier geste : la page reste légère pour qui ne l'essaie pas
    if (!joue || pretes) return;
    let utile = true;
    const continuer = (): void => { if (utile) setRecues((avant) => [...avant, force]); };
    const minuteur = setTimeout(continuer, ATTENTE_MS);
    chargerImages(nomsDe(force)).then(continuer, continuer);
    return () => { utile = false; clearTimeout(minuteur); };
  }, [force, joue, pretes]);
  useEffect(() => {
    if (!enCours(envoi) || !pretes) return;
    const minuteur = setTimeout(() => { setEnvoi((avant) => (avant ? avancer(avant) : avant)); }, ETAPE_MS);
    return () => { clearTimeout(minuteur); };
  }, [envoi, pretes]);
  return { image: imageDe(envoi, force), repos: possible ? reposDe(force) : null, lieu: envoi ? lieuDe(envoi) : null, envoyer };
}
