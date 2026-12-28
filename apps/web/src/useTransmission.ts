'use client';
// Le geste d'une échelle sans 3D : chaque appui montre une transmission ou une ouverture, une image après l'autre.
import { useCallback, useEffect, useState } from 'react';
import { imageDuJeu, type Envoi, type Jeu } from '@neuromiwa/scenes/suite';
import { chargerImages } from './ImageFixe';

export interface Transmission {
  readonly image: string | null; // null : la scène est au repos
  readonly repos: string | null; // la scène au repos, avec ce réglage ; null : l'image générale la montre déjà
  readonly lieu: string | null; // les mêmes clés que la scène en 3D
  readonly envoyer: () => void;
}
interface Suivi { readonly scene: string; readonly envoi: Envoi | null }
const ATTENTE_MS = 6000; // au-delà, on n'attend plus les images : les explications avancent quand même
const envoiDe = (suivi: Suivi | null, jeu: Jeu): Envoi | null => (suivi?.scene === jeu.scene ? suivi.envoi : null); // un départ ne passe pas d'une échelle à l'autre

// « jeu » : absent quand la 3D est là, ou quand l'échelle a un autre geste. Le même objet d'un rendu à l'autre.
export function useTransmission(jeu: Jeu | null): Transmission {
  const [suivi, setSuivi] = useState<Suivi | null>(null);
  const [recus, setRecus] = useState<readonly Jeu[]>([]); // ceux dont les images sont là
  const envoi = jeu ? envoiDe(suivi, jeu) : null;
  const pret = jeu !== null && recus.includes(jeu);
  const envoyer = useCallback(() => { if (jeu) setSuivi((avant) => ({ scene: jeu.scene, envoi: jeu.envoyer(envoiDe(avant, jeu)) })); }, [jeu]);
  useEffect(() => { setSuivi((avant) => (jeu && avant ? { scene: jeu.scene, envoi: jeu.oublierFinie(envoiDe(avant, jeu)) } : null)); }, [jeu]); // sinon, son explication reviendrait après celle du réglage
  const joue = jeu !== null && jeu.enCours(envoi);
  useEffect(() => { // les images n'arrivent qu'au premier geste : la page reste légère pour qui ne l'essaie pas
    if (!jeu || !joue || pret) return;
    let utile = true;
    const continuer = (): void => { if (utile) setRecus((avant) => [...avant, jeu]); };
    const minuteur = setTimeout(continuer, ATTENTE_MS);
    chargerImages(jeu.images).then(continuer, continuer);
    return () => { utile = false; clearTimeout(minuteur); };
  }, [jeu, joue, pret]);
  useEffect(() => {
    if (!jeu?.enCours(envoi) || !pret) return;
    const minuteur = setTimeout(() => { setSuivi({ scene: jeu.scene, envoi: jeu.avancer(envoi) }); }, jeu.etapeMs);
    return () => { clearTimeout(minuteur); };
  }, [jeu, envoi, pret]);
  return { image: jeu ? imageDuJeu(jeu, envoi) : null, repos: jeu?.repos ?? null, lieu: jeu && envoi ? jeu.lieuDe(envoi) : null, envoyer };
}
