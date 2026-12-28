// Le geste de la synapse sans aucune 3D : la même transmission, en images prises dans la scène (pipeline/legere/images.mjs), l'une après l'autre.
// Aucune courbe ici : le site ne calcule pas de tension pour cette synapse, il n'en montre donc pas. Calcul pur.
import { creerSuite, imageDuJeu, type Envoi, type Etape, type Jeu } from '../suite';
import LISTE from './etapes.json';
import { DEPART, FORCES, type Force } from './force';
import { ARRIVEE, type LIEUX } from './rythme';

export const ETAPES: readonly Etape[] = LISTE;
const nommer = (id: string, force: Force): string => `transmission-${id}${force === DEPART ? '' : `-${force}`}`;
export const nomsDe = (force: Force): readonly string[] => ETAPES.map((e) => nommer(e.id, force));
export const reposDe = (force: Force): string | null => (force === DEPART ? null : nommer('repos', force)); // null : l'image générale de la synapse la montre déjà
export const ETAPE_MS = 1400; // le temps de voir et de lire, bien en dessous de ce qui pourrait clignoter

const SUITE = creerSuite(ETAPES.length);
export const { enCours, envoyer, avancer, oublierFinie } = SUITE;
// Ce que la page annonce : les mêmes clés que la scène en 3D. L'explication reste après la dernière image, le temps de la lire.
export const lieuDe = ({ rang }: Envoi): Exclude<typeof LIEUX[number], 'synapse'> => ((ETAPES[rang]?.age ?? Infinity) >= ARRIVEE ? 'liberation' : 'arrivee');
// Un jeu d'images par force : toujours le même objet, la page sait ainsi lequel elle a déjà reçu.
export const JEUX = Object.fromEntries(FORCES.map((force): [Force, Jeu] => [force, { scene: 'synapse', images: nomsDe(force), repos: reposDe(force), lieuDe, etapeMs: ETAPE_MS, ...SUITE }])) as Readonly<Record<Force, Jeu>>;
export const imageDe = (envoi: Envoi | null, force: Force): string | null => imageDuJeu(JEUX[force], envoi);
