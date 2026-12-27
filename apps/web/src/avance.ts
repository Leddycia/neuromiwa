'use client';
// L'accueil prépare la visite : pendant qu'on le lit, les fichiers 3D arrivent un par un, et le cerveau s'ouvre plus vite.
import { useCallback, useEffect, useRef } from 'react';
import { niveauInitial, type Appareil } from '@neuromiwa/engine/qualite';
import { BUSTE, DOSSIER_CERVEAU, FICHIERS_CERVEAU } from '@neuromiwa/scenes/fichiers';
import { connexionFaible, lireAppareil } from './appareil';
import { lire, type Preferences } from './preferences';

const ATTENTE_MS = 3000; // le premier écran passe d'abord
const LISTE_DU_CODE = '/code-3d.json'; // écrite à la construction du site
const CODE = /^\/_next\/static\/chunks\/[\w.-]+\.js$/;

// Rien si le visiteur ne veut pas de 3D, économise ses données ou capte mal : la visite ne prendra que ce qu'il demande.
export function aPreparer({ image, entreeVue }: Pick<Preferences, 'image' | 'entreeVue'>, appareil: Appareil, faible: boolean): readonly string[] {
  const niveau = appareil.economie || faible ? null : niveauInitial(image, appareil);
  if (!niveau) return [];
  return [...(entreeVue ? [] : [BUSTE]), ...FICHIERS_CERVEAU[niveau]].map((fichier) => `/3d/${DOSSIER_CERVEAU}/${fichier}`);
}

export function lireListe(lue: unknown): readonly string[] {
  if (!Array.isArray(lue) || !lue.every((a): a is string => typeof a === 'string' && CODE.test(a))) throw new Error('Liste du code 3D illisible');
  return lue;
}

async function preparer(signal: AbortSignal): Promise<void> {
  const fichiers = aPreparer(lire(), lireAppareil(), connexionFaible());
  if (fichiers.length === 0) return;
  const recevoir = async (adresse: string): Promise<Response> => {
    const reponse = await fetch(adresse, { signal, priority: 'low' });
    if (!reponse.ok) throw new Error(`${adresse} : ${reponse.status}`);
    return reponse;
  };
  // Le code est reçu sans être exécuté : l'exécuter ici figerait l'accueil près d'une seconde sur un téléphone modeste.
  const code = lireListe(await (await recevoir(LISTE_DU_CODE)).json());
  // L'un après l'autre : si le visiteur part, un seul fichier est coupé. Le navigateur les garde, la visite les relira.
  for (const adresse of [...code, ...fichiers]) await (await recevoir(adresse)).arrayBuffer();
}

// Rend la fonction à appeler quand le visiteur approche d'un lien vers la visite : on n'attend plus.
export function usePreparation(): () => void {
  const arret = useRef<AbortController | null>(null);
  const commencer = useCallback(() => {
    if (arret.current) return;
    const { signal } = arret.current = new AbortController();
    preparer(signal).catch((erreur: unknown) => { if (!signal.aborted) console.warn('Visite non préparée : elle chargera ses fichiers à l’ouverture', erreur); });
  }, []);
  useEffect(() => {
    let minuteur = 0;
    const patienter = (): void => { minuteur = window.setTimeout(commencer, ATTENTE_MS); };
    if (document.readyState === 'complete') patienter(); else addEventListener('load', patienter, { once: true });
    return () => {
      clearTimeout(minuteur);
      removeEventListener('load', patienter);
      arret.current?.abort();
      arret.current = null;
    };
  }, [commencer]);
  return commencer;
}
