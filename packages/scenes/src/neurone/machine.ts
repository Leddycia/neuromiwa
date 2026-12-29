// La face « machine » : un neurone artificiel. Chaque entrée est multipliée par son poids, tout est additionné, une seule valeur sort. Illustration, mais les valeurs montrées sont celles du calcul.
import { Vector3, type Node, type UniformNode } from 'three/webgpu';
import { float, mix, smoothstep, uniform, vec3 } from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { assembler, boule, cloche, lien, seul, trajet, type Artificiel } from '../artificiel';
import { COULEUR_ONDE } from '../cerveau/lueur';
import { approcher } from '../synapse/force';
import { calculer, DEPART, type Reglage } from './calcul';

const CYCLE_S = 3.2; // toutes les entrées partent ensemble, puis la sortie : un calcul, pas une impulsion
const RAYON_SOMME = 0.013;
const RAYON_NOEUD = 0.0062;
const LIEN = { fin: 0.0007, plus: 0.0027, sortie: 0.0019 } as const; // un poids de 0 laisse un fil, un poids de 1 ou de −1 un gros trait
const PLEIN = 1.5; // la somme à partir de laquelle l'éclat ne monte plus
const VITESSE = 2; // par seconde : plus lent que la synapse. Un poids agité de −1 à 1 ne doit jamais faire clignoter l'image plus de trois fois par seconde.
const TEINTE_NEGATIVE = vec3(1.15, 0.4, 1.5); // un poids négatif retranche : sa valeur passe en violet
const N = DEPART.length;
const [SOMME, VERS_SORTIE] = [2 * N, 2 * N + 1]; // les rôles ; avant eux, les liens des entrées (0 à N − 1), puis leurs boules (N à 2N − 1)

// Tout est à droite de la somme, vu de la place de départ : c'est la moitié que le miroir laisse à l'IA. « droite » et « haut » suivent l'écran, « avant » va vers le visiteur.
const VERS_LE_VISITEUR = new Vector3(-0.5, 0.12, -0.86).normalize();
const DROITE = new Vector3(0, 1, 0).cross(VERS_LE_VISITEUR).normalize();
const HAUT = VERS_LE_VISITEUR.clone().cross(DROITE);
const place = (droite: number, haut: number, avant: number): Vector3 => new Vector3().addScaledVector(DROITE, droite).addScaledVector(HAUT, haut).addScaledVector(VERS_LE_VISITEUR, avant);
const ENTREES = [place(0.023, 0.057, 0.01), place(0.057, 0.04, -0.016), place(0.071, 0.008, 0.012)] as const satisfies { length: typeof DEPART.length };
export const SORTIE = place(0.05, -0.036, 0);
export const placeEntree = (rang: number): Vector3 => ENTREES[rang]?.clone() ?? new Vector3();
// Où la page écrit le nom de chaque boule : juste au-dessus d'elle.
const dessus = (boule: Vector3): Vector3 => boule.clone().addScaledVector(HAUT, RAYON_NOEUD * 1.25);
export const ETIQUETTES: Readonly<Record<string, Vector3>> = { ...Object.fromEntries(ENTREES.map((e, i) => [`entree-${i + 1}`, dessus(e)])), resultat: dessus(SORTIE) };

export interface NeuroneArtificiel extends Artificiel {
  readonly regler: (reglage: Reglage) => void;
  readonly suivre: (instant: number) => void;
}
type Valeur = UniformNode<'float', number>;

export function creerMachine({ temps, vivant }: Contexte, cote: Node<'bool'>): NeuroneArtificiel {
  const centre = new Vector3();
  const morceaux = [
    ...ENTREES.map((e, i) => lien({ de: e, a: centre, rayon: LIEN.fin, poids: 0.6, role: i })),
    ...ENTREES.map((e, i) => boule(e, RAYON_NOEUD, 0, 0.6, N + i)),
    boule(centre, RAYON_SOMME, 0, 0.8, SOMME),
    lien({ de: centre, a: SORTIE, rayon: LIEN.sortie, poids: 0.6, role: VERS_SORTIE }), boule(SORTIE, RAYON_NOEUD * 1.25, 1, 0.8, VERS_SORTIE),
  ];
  // Les nombres du calcul, tels que la carte graphique les lit. D'un réglage à l'autre, ils glissent doucement.
  const cibles = (reglage: Reglage): readonly number[] => { const { somme, resultat } = calculer(reglage); return [...reglage.map((e) => e.valeur), ...reglage.map((e) => e.poids), somme, resultat]; };
  let voulues = cibles(DEPART);
  const vives: readonly Valeur[] = voulues.map((v) => uniform(v));
  const [entrees, poids, somme, resultat] = [vives.slice(0, N), vives.slice(N, 2 * N), vives[2 * N] as Valeur, vives[2 * N + 1] as Valeur];
  const parPiece = (valeurs: readonly Node<'float'>[], premier: number): Node<'float'> => valeurs.reduce<Node<'float'>>((total, v, i) => total.add(v.mul(seul(premier + i))), float(0));

  const phase = temps.div(CYCLE_S).fract();
  const [poidsIci, valeurIci] = [parPiece(poids, 0), parPiece(entrees, 0)];
  const passage = cloche(trajet().x.sub(phase.div(0.42)), 0.1).mul(valeurIci).mul(poidsIci.abs()).mul(1.3); // ce qui avance vers la somme : l'entrée multipliée par son poids
  const eclatSomme = somme.abs().div(PLEIN).min(1);
  const eclatResultat = resultat.div(PLEIN).min(1);
  const addition = smoothstep(0.36, 0.46, phase).mul(smoothstep(0.5, 0.66, phase).oneMinus()).mul(eclatSomme).mul(seul(SOMME));
  const sortie = cloche(trajet().x.sub(phase.sub(0.52).div(0.3)), 0.12).mul(smoothstep(0.48, 0.54, phase)).mul(eclatResultat.mul(1.3)).mul(seul(VERS_SORTIE));
  // Visible même quand rien ne bouge : la valeur de chaque entrée, et le résultat.
  const repos = parPiece(entrees, N).mul(0.42).add(poidsIci.abs().mul(0.12)).add(eclatResultat.mul(0.5).mul(seul(VERS_SORTIE)).mul(trajet().x.greaterThan(0.995).select(float(1), float(0.2))));
  const negatif = (v: Node<'float'>): Node<'float'> => smoothstep(0, 0.1, v.negate()); // la teinte arrive peu à peu, sans saut au passage par 0
  const retranche = negatif(poidsIci).max(negatif(somme.mul(seul(SOMME))));
  const machine = assembler(morceaux, passage.add(addition).add(sortie).mul(vivant).add(repos), seul(SOMME), cote, {
    teinte: mix(COULEUR_ONDE, TEINTE_NEGATIVE, retranche), gonfle: poidsIci.abs().mul(LIEN.plus),
  });
  let avant: number | null = null; // rien n'a encore été affiché : le premier réglage est déjà en place
  return {
    ...machine,
    regler: (reglage) => { voulues = cibles(reglage); },
    suivre: (instant) => {
      const duree = avant === null ? Infinity : Math.abs(instant - avant); // même en mouvement réduit : un saut de couleur gênerait plus qu'un passage doux
      avant = instant;
      vives.forEach((v, i) => { v.value = approcher(v.value, voulues[i] ?? 0, duree, VITESSE); });
    },
  };
}
