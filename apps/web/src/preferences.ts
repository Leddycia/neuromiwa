'use client';
// Réglages du visiteur et bonnes réponses au quiz, gardés dans son navigateur seulement.
import { useSyncExternalStore } from 'react';
import type { ChoixQualite } from '@neuromiwa/engine/qualite';
import { CLE_LANGUE } from './detection';

export type Mouvement = 'appareil' | 'reduit';
export interface Preferences { readonly image: ChoixQualite; readonly mouvement: Mouvement; readonly inclinaison: boolean; readonly entreeVue: boolean; readonly guideVu: boolean; readonly quiz: readonly string[] }

const CLE = 'neuromiwa.preferences';
const DEFAUT: Preferences = { image: 'auto', mouvement: 'appareil', inclinaison: false, entreeVue: false, guideVu: false, quiz: [] };
const IMAGES: readonly string[] = ['auto', 'legere', 'fine', 'texte'];
const QUESTION = /^[a-z][a-z0-9-]*$/;

// Une valeur inconnue ou abîmée revient au réglage de départ.
export function decoder(brut: string | null): Preferences {
  if (!brut) return DEFAUT;
  try {
    const lu = JSON.parse(brut) as Partial<Record<keyof Preferences, unknown>> | null;
    return {
      image: typeof lu?.image === 'string' && IMAGES.includes(lu.image) ? lu.image as ChoixQualite : DEFAUT.image,
      mouvement: lu?.mouvement === 'reduit' ? 'reduit' : 'appareil',
      inclinaison: lu?.inclinaison === true,
      entreeVue: lu?.entreeVue === true,
      guideVu: typeof lu?.guideVu === 'boolean' ? lu.guideVu : lu?.entreeVue === true, // qui connaissait déjà le site avant le guide n'est pas un nouveau venu
      quiz: Array.isArray(lu?.quiz) ? [...new Set(lu.quiz.filter((id): id is string => typeof id === 'string' && QUESTION.test(id)))] : DEFAUT.quiz, // les questions du quiz déjà réussies
    };
  } catch { return DEFAUT; } // contenu illisible : le visiteur retrouve les réglages de départ
}

let memoire: Preferences | null = null;
const abonnes = new Set<() => void>();
export function lire(): Preferences {
  if (memoire) return memoire;
  let brut: string | null = null;
  try { brut = localStorage.getItem(CLE); } catch { /* stockage interdit par le navigateur : on garde les réglages en mémoire */ }
  memoire = decoder(brut);
  return memoire;
}
export function changer(nouveau: Partial<Preferences>): void {
  memoire = { ...lire(), ...nouveau };
  try { localStorage.setItem(CLE, JSON.stringify(memoire)); } catch { /* idem : le choix vaut pour cette visite */ }
  abonnes.forEach((f) => { f(); });
}
// Tout ce que le site garde sur cet appareil : les réglages et la langue. Faux si le navigateur refuse.
export function effacer(): boolean {
  try { [CLE, CLE_LANGUE].forEach((cle) => { localStorage.removeItem(cle); }); } catch { return false; }
  memoire = DEFAUT;
  abonnes.forEach((f) => { f(); });
  return true;
}
// Réglages changés ou effacés dans un autre onglet, ou page retrouvée par « Retour » : ce qui est gardé fait foi, pas l'ancienne mémoire.
export function relire(): void {
  memoire = null;
  abonnes.forEach((f) => { f(); });
}
if (typeof window !== 'undefined') {
  addEventListener('storage', relire);
  addEventListener('pageshow', (e) => { if (e.persisted) relire(); });
}
const suivre = (f: () => void): (() => void) => { abonnes.add(f); return () => { abonnes.delete(f); }; };
export const usePreferences = (): Preferences => useSyncExternalStore(suivre, lire, () => DEFAUT);

const REQUETE = '(prefers-reduced-motion: reduce)';
const suivreAppareil = (f: () => void): (() => void) => {
  const m = matchMedia(REQUETE);
  m.addEventListener('change', f);
  return () => { m.removeEventListener('change', f); };
};
export function useCalme(): boolean {
  const appareil = useSyncExternalStore(suivreAppareil, () => matchMedia(REQUETE).matches, () => false);
  return usePreferences().mouvement === 'reduit' || appareil;
}

// L'inclinaison n'est proposée que sur un appareil tactile qui connaît ces mesures.
const sansSuite = (): (() => void) => () => undefined;
export const useTactile = (): boolean => useSyncExternalStore(sansSuite, () => matchMedia('(pointer: coarse)').matches, () => false);
export const usePenchable = (): boolean => useSyncExternalStore(sansSuite, () => matchMedia('(pointer: coarse)').matches && 'DeviceOrientationEvent' in window, () => false);
