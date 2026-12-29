// La face « IA » : un réseau à couches. Les valeurs entrent en bas, traversent chaque couche une seule fois, et ressortent en haut. Illustration.
import { Vector3, type Node } from 'three/webgpu';
import { float } from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { assembler, boule, cloche, lien, trajet, type Artificiel } from '../artificiel';
import { creerHasard } from '../cerveau/fibres';

const CYCLE_S = 5.2;
export const ETAGES: readonly number[] = [5, 6, 6, 6, 3]; // nombre de neurones artificiels de chaque couche, de l'entrée à la sortie
const [HAUTEUR, RAYON_COUCHE] = [2.5, 0.52]; // mm
const [RAYON_NOEUD, RAYON_LIEN] = [0.058, 0.0085];

export const placeNoeud = (etage: number, rang: number): Vector3 => {
  const nombre = ETAGES[etage] ?? 1;
  const tour = (rang / nombre) * Math.PI * 2 + etage * 0.5;
  return new Vector3(Math.cos(tour) * RAYON_COUCHE, (etage / (ETAGES.length - 1) - 0.5) * HAUTEUR, Math.sin(tour) * RAYON_COUCHE);
};

export function creerMachine({ temps, vivant }: Contexte, cote: Node<'bool'>): Artificiel {
  const hasard = creerHasard(1958);
  const rangs = (etage: number): readonly number[] => Array.from({ length: ETAGES[etage] ?? 0 }, (_, i) => i);
  const morceaux = ETAGES.flatMap((_, etage) => rangs(etage).flatMap((i) => [
    boule(placeNoeud(etage, i), RAYON_NOEUD, 0, 1, etage),
    ...rangs(etage + 1).map((j) => {
      const poids = 0.15 + 0.85 * hasard() ** 2;
      return lien({ de: placeNoeud(etage, i), a: placeNoeud(etage + 1, j), rayon: RAYON_LIEN * (0.35 + 0.65 * poids), poids, role: etage });
    }),
  ]));
  // Tout avance du même pas : la couche d'après attend la couche d'avant, et rien ne revient en arrière.
  const front = temps.div(CYCLE_S).fract().mul(ETAGES.length + 1.2).sub(0.6);
  const eclat = cloche(trajet().x.add(trajet().z).sub(front), 0.16).mul(trajet().y.mul(0.85).add(0.15));
  return assembler(morceaux, eclat.mul(vivant), float(0), cote);
}
