// Où se trouve chaque chose, à l'échelle des molécules. Une unité vaut 10 nanomètres ; la membrane est à la hauteur zéro, le dehors du neurone est en haut. Données pures.
// Les atomes du filtre viennent de la structure relevée (pipeline/canaux) ; la place des canaux, des lipides et des ions libres est dessinée.
import { Vector3 } from 'three/webgpu';
import type { Niveau } from '@neuromiwa/engine';
import { creerHasard } from '../cerveau/fibres';
import FILTRE from './filtre.json';
import { FENETRES, type Canal } from './rythme';

export type Ion = 'sodium' | 'potassium' | 'calcium';
export const RAYONS: Readonly<Record<Ion, number>> = { sodium: 0.0102, potassium: 0.0138, calcium: 0.01 }; // rayons ioniques, Shannon, 1976 (doi 10.1107/S0567739476001551)
export const CANAUX: Readonly<Record<Canal, { readonly ecart: number; readonly rayon: number }>> = { // écart : place sur la ligne, de gauche à droite ; rayon : à la hauteur des voisins
  sodium: { ecart: -1.3, rayon: 0.69 }, nmda: { ecart: 0, rayon: 0.58 }, potassium: { ecart: 1.18, rayon: 0.57 },
};
export const ATOMES = FILTRE.atomes.map(([x, y, z, element]) => ({ place: new Vector3(Number(x), Number(y), Number(z)), element: String(element) }));
export const SITES: readonly number[] = FILTRE.ions; // hauteur des quatre places des ions, du dedans vers le dehors
export const POCHES: readonly { readonly ecart: number; readonly hauteur: number }[] = FILTRE.poches.map(([ecart = 0, hauteur = 0]) => ({ ecart, hauteur })); // où se fixe le glutamate
export const ESPACE_FILTRE = (SITES[2] ?? 0) - (SITES[0] ?? 0); // les ions s'y suivent une place sur deux
export const ROULEMENT = 0.35; // s : entre deux ions, dans le filtre à potassium

export interface Passage {
  readonly approche: number; // s : du liquide à l'entrée du passage étroit
  readonly seuil: number; // hauteurs : là où l'ion rejoint l'axe, puis l'entrée, la sortie, et là où il quitte l'axe
  readonly entree: number;
  readonly sortie: number;
  readonly fin: number;
  readonly vitesse: number; // unités par seconde
  readonly eloigne: number; // s
}
export const PASSAGES: Readonly<Record<Canal, Passage>> = {
  sodium: { approche: 0.8, seuil: 0.62, entree: 0.34, sortie: -0.3, fin: -0.44, vitesse: 0.6, eloigne: 0.9 },
  nmda: { approche: 0.8, seuil: 0.37, entree: 0.3, sortie: -0.32, fin: -0.46, vitesse: 0.6, eloigne: 0.9 }, // entrée de côté, entre les deux étages de la protéine
  potassium: { approche: 0.9, seuil: -0.36, entree: -0.02, sortie: 0.2, fin: 0.34, vitesse: ESPACE_FILTRE / ROULEMENT, eloigne: 1 },
};

export interface Passant {
  readonly ion: Ion;
  readonly depart: number; // s, depuis l'ouverture : quand il commence à s'approcher
  readonly attente: number; // s : jusque-là, il ne bouge pas
  readonly de: Vector3;
  readonly vers: Vector3;
  readonly dejaLa: boolean; // au repos, il est dans le filtre
  readonly reste: boolean; // à la fermeture, il y a pris la place d'un autre
}
const DANS_LE_FILTRE = 3; // deux ions dans le filtre, un dans la cavité dessous
const SORTANTS = Math.round((FENETRES.potassium[1] - FENETRES.potassium[0] - PASSAGES.potassium.approche) / ROULEMENT);
const ORDRE: Readonly<Record<Exclude<Canal, 'potassium'>, { readonly ions: readonly Ion[]; readonly premier: number; readonly suite: number }>> = {
  sodium: { ions: Array.from({ length: 7 }, () => 'sodium' as const), premier: -0.3, suite: 0.26 },
  nmda: { ions: ['sodium', 'calcium', 'sodium', 'sodium', 'calcium', 'sodium'], premier: -0.3, suite: 0.21 },
};

// Un point du liquide, à portée du passage, du côté demandé. En arrière du plan de coupe, sinon on ne le verrait pas.
function autour(hasard: () => number, dehors: boolean, lateral: boolean): Vector3 {
  const cote = hasard() < 0.5 ? -1 : 1;
  return new Vector3(cote * (lateral ? 0.62 + hasard() * 0.12 : 0.08 + hasard() * 0.4), dehors ? (lateral ? 0.34 + hasard() * 0.16 : 0.74 + hasard() * 0.34) : -0.5 - hasard() * 0.4, 0.02 - hasard() * 0.18);
}
export function placerPassants(canal: Canal): readonly Passant[] {
  const hasard = creerHasard(20261228);
  if (canal !== 'potassium') {
    const { ions, premier, suite } = ORDRE[canal];
    return ions.map((ion, i) => ({ ion, depart: premier + i * suite, attente: 0, de: autour(hasard, true, canal === 'nmda'), vers: autour(hasard, false, false), dejaLa: false, reste: false }));
  }
  const { approche, entree, vitesse } = PASSAGES.potassium;
  return Array.from({ length: SORTANTS + DANS_LE_FILTRE }, (_, i) => ({
    ion: 'potassium' as const, attente: i < DANS_LE_FILTRE ? approche : 0,
    depart: i * ROULEMENT - ((SITES[2] ?? 0) - entree) / vitesse, // au repos, le premier est sur la troisième place, le suivant sur la première
    de: autour(hasard, false, false), vers: autour(hasard, true, false).multiplyScalar(0.8), dejaLa: i < DANS_LE_FILTRE, reste: i >= SORTANTS,
  }));
}

export const AMBIANTS: Readonly<Record<Niveau, number>> = { mobile: 110, bureau: 200 };
const LARGE = 2.1;
// Les ions du liquide, des deux côtés. Leurs proportions sont dessinées ; l'eau et le chlorure ne sont pas montrés.
export function placerAmbiants(niveau: Niveau): readonly { readonly ion: Ion; readonly place: Vector3 }[] {
  const hasard = creerHasard(1952);
  return Array.from({ length: AMBIANTS[niveau] }, (_, i) => {
    const dehors = i % 5 < 3;
    const rang = Math.floor(i / 5); // un ion sur neuf est de l'autre sorte : la répartition ne dépend pas du hasard
    const [rayon, tour] = [LARGE * Math.sqrt(hasard()), hasard() * Math.PI * 2];
    const [rare, courant]: [Ion, Ion] = dehors ? [rang % 2 === 0 ? 'calcium' : 'potassium', 'sodium'] : ['sodium', 'potassium'];
    return { ion: (rang + (i % 5) * 2) % 9 === 0 ? rare : courant, place: new Vector3(Math.cos(tour) * rayon, dehors ? 0.32 + hasard() * 1.45 : -0.32 - hasard() * 0.9, Math.sin(tour) * rayon) };
  });
}

export const LIPIDES: Readonly<Record<Niveau, number>> = { mobile: 1250, bureau: 1750 }; // par couche
export const TETE = 0.2; // hauteur des têtes : une membrane d'environ 4 nm
export const DEMI_MEMBRANE = 0.23;
export function placerLipides(niveau: Niveau): readonly { readonly x: number; readonly z: number; readonly sens: 1 | -1; readonly tour: number }[] {
  const hasard = creerHasard(77);
  const nombre = LIPIDES[niveau];
  const pas = LARGE * Math.sqrt(Math.PI / nombre);
  // Rangés en spirale régulière, un peu bousculés : ni rangs visibles, ni trous.
  return ([1, -1] as const).flatMap((sens) => Array.from({ length: nombre }, (_, i) => {
    const [rayon, angle] = [LARGE * Math.sqrt((i + 0.5) / nombre), i * 2.399963 + (sens < 0 ? 1.1 : 0)];
    const large = pas * 0.16;
    return { x: Math.cos(angle) * rayon + (hasard() - 0.5) * large, z: Math.sin(angle) * rayon + (hasard() - 0.5) * large, sens, tour: hasard() * Math.PI * 2 };
  }));
}
