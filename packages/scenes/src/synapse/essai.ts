// Le geste de la synapse sans aucune 3D : la même transmission, en images prises dans la scène (pipeline/legere/images.mjs), l'une après l'autre.
// Aucune courbe ici : le site ne calcule pas de tension pour cette synapse, il n'en montre donc pas. Calcul pur.
import LISTE from './etapes.json';
import { DEPART, type Force } from './force';
import { ARRIVEE, type LIEUX } from './rythme';

export interface Etape { readonly id: string; readonly age: number } // âge : secondes depuis le départ de l'impulsion, dans la scène en 3D
export interface Envoi { readonly rang: number; readonly encore: boolean } // rang : l'étape montrée, ou le nombre d'étapes quand tout est fini ; encore : une autre impulsion attend

export const ETAPES: readonly Etape[] = LISTE;
const nommer = (id: string, force: Force): string => `transmission-${id}${force === DEPART ? '' : `-${force}`}`;
export const nomsDe = (force: Force): readonly string[] => ETAPES.map((e) => nommer(e.id, force));
export const reposDe = (force: Force): string | null => (force === DEPART ? null : nommer('repos', force)); // null : l'image générale de la synapse la montre déjà
export const ETAPE_MS = 1400; // le temps de voir et de lire, bien en dessous de ce qui pourrait clignoter

const PREMIER: Envoi = { rang: 0, encore: false };
export const enCours = (envoi: Envoi | null): envoi is Envoi => envoi !== null && envoi.rang < ETAPES.length;
// Un appui ne coupe pas la transmission qui passe : comme en 3D, il en prépare une seule autre.
export const envoyer = (envoi: Envoi | null): Envoi => (enCours(envoi) ? { ...envoi, encore: true } : PREMIER);
export function avancer(envoi: Envoi): Envoi {
  if (!enCours(envoi)) return envoi;
  if (envoi.rang + 1 < ETAPES.length) return { ...envoi, rang: envoi.rang + 1 };
  return envoi.encore ? PREMIER : { rang: ETAPES.length, encore: false };
}
export const oublierFinie = (envoi: Envoi | null): Envoi | null => (enCours(envoi) ? envoi : null);
export const imageDe = (envoi: Envoi | null, force: Force): string | null => (envoi ? nomsDe(force)[envoi.rang] ?? null : null);
// Ce que la page annonce : les mêmes clés que la scène en 3D. L'explication reste après la dernière image, le temps de la lire.
export const lieuDe = ({ rang }: Envoi): Exclude<typeof LIEUX[number], 'synapse'> => ((ETAPES[rang]?.age ?? Infinity) >= ARRIVEE ? 'liberation' : 'arrivee');
