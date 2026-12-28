// Le geste des canaux sans aucune 3D : la même ouverture, en images prises dans la scène (pipeline/legere/images.mjs). Calcul pur.
import { creerSuite, type Envoi, type Etape, type Jeu } from '../suite';
import LISTE from './etapes.json';
import { lieuA, type Lieu } from './rythme';

export const ETAPES: readonly Etape[] = LISTE;
// Ce que la page annonce : les mêmes clés que la scène en 3D. L'explication reste après la dernière image, le temps de la lire.
export const lieuDe = ({ rang }: Envoi): Lieu => lieuA((ETAPES[rang] ?? ETAPES.at(-1))?.age ?? 0);
export const JEU: Jeu = {
  scene: 'canaux', images: ETAPES.map((e) => `canaux-etape-${e.id}`), repos: null, lieuDe,
  etapeMs: 3000, // chaque étape a son explication : le temps de la lire
  ...creerSuite(ETAPES.length),
};
