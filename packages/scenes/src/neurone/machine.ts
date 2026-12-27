// La face « machine » : un neurone artificiel. Chaque entrée est multipliée par son poids, tout est additionné, une seule valeur sort. Illustration.
import { Vector3, type Node } from 'three/webgpu';
import { smoothstep } from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { assembler, boule, cloche, lien, seul, trajet, type Artificiel } from '../artificiel';

const CYCLE_S = 3.2; // toutes les entrées partent ensemble, puis la sortie : un calcul, pas une impulsion
const POIDS = [0.9, 0.35, 0.65, 0.2, 1, 0.5, 0.75, 0.3] as const;
const RAYON_SOMME = 0.013;
const RAYON_NOEUD = 0.0052;
export const SORTIE = new Vector3(-0.02, -0.1, -0.015);
export const PIECES_MACHINE = { entrees: POIDS.length, lien: 0.0019 } as const;
const [ENTREE, SOMME, VERS_SORTIE] = [0, 1, 2]; // les rôles

// Les entrées, réparties au-dessus et autour de la somme.
export const placeEntree = (rang: number): Vector3 => {
  const hauteur = 0.95 - (rang / (POIDS.length - 1)) * 1.15;
  const tour = rang * 2.4;
  const large = Math.sqrt(1 - Math.min(1, hauteur * hauteur));
  return new Vector3(Math.cos(tour) * large, hauteur, Math.sin(tour) * large).multiplyScalar(0.068 + 0.014 * (rang % 3));
};

export function creerMachine({ temps, vivant }: Contexte, cote: Node<'bool'>): Artificiel {
  const centre = new Vector3();
  const epaisseur = (poids: number): number => PIECES_MACHINE.lien * (0.22 + 0.78 * poids);
  const morceaux = [
    ...POIDS.map((poids, i) => lien({ de: placeEntree(i), a: centre, rayon: epaisseur(poids), poids, role: ENTREE })),
    lien({ de: centre, a: SORTIE, rayon: epaisseur(1), poids: 1, role: VERS_SORTIE }),
    ...POIDS.map((p, i) => boule(placeEntree(i), RAYON_NOEUD, 0, p, ENTREE)),
    boule(centre, RAYON_SOMME, 0, 1, SOMME), boule(SORTIE, RAYON_NOEUD * 1.4, 1, 1, VERS_SORTIE),
  ];
  const phase = temps.div(CYCLE_S).fract();
  const entrees = cloche(trajet().x.sub(phase.div(0.42)), 0.1).mul(trajet().y.mul(0.85).add(0.15)).mul(seul(ENTREE));
  const somme = smoothstep(0.36, 0.46, phase).mul(smoothstep(0.5, 0.66, phase).oneMinus()).mul(seul(SOMME));
  const sortie = cloche(trajet().x.sub(phase.sub(0.52).div(0.3)), 0.12).mul(smoothstep(0.48, 0.54, phase)).mul(seul(VERS_SORTIE));
  return assembler(morceaux, entrees.add(somme).add(sortie).mul(vivant), seul(SOMME), cote);
}
