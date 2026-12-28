// La face « machine » : un poids. Une valeur arrive, elle est multipliée par un nombre, le résultat repart aussitôt. Rien n'attend, rien n'est lâché. Illustration.
import { TorusGeometry, Vector3, type Node } from 'three/webgpu';
import { float, mix } from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { assembler, boule, cloche, lien, marquer, seul, trajet, type Artificiel } from '../artificiel';

const CYCLE_S = 2.8;
const ENTREE = new Vector3(0, 0.27, 0);
export const SORTIE = new Vector3(0, -0.27, 0);
const [LIEN, ANNEAU] = [0, 1]; // les rôles
const PASSAGE = 0.45; // part du cycle où la valeur atteint le poids

// « poids » : le nombre réglé par le visiteur. La valeur ressort multipliée par lui, et l'anneau qui le porte est plus clair quand il est grand.
export function creerMachine({ temps, vivant }: Contexte, cote: Node<'bool'>, poids: Node<'float'>): Artificiel {
  const anneau = (rayon: number, tube: number, y: number): ReturnType<typeof marquer> => marquer(new TorusGeometry(rayon, tube, 14, 56).rotateX(Math.PI / 2).translate(0, y, 0).toNonIndexed(), 0.5, 1, ANNEAU);
  const morceaux = [
    lien({ de: ENTREE, a: SORTIE, rayon: 0.011, poids: 1, role: LIEN }),
    boule(ENTREE, 0.036, 0, 1, LIEN), boule(SORTIE, 0.036, 1, 1, LIEN),
    anneau(0.062, 0.015, 0), anneau(0.046, 0.005, 0.034), anneau(0.046, 0.005, -0.034),
  ].map((m) => { m.deleteAttribute('uv'); return m; });
  const phase = temps.div(CYCLE_S).fract();
  const ici = trajet().x;
  const force = mix(float(1), poids, ici.greaterThan(0.5).select(float(1), float(0)));
  const valeur = cloche(ici.sub(phase.div(PASSAGE * 2)), 0.07).mul(force).mul(seul(LIEN));
  const calcul = cloche(phase.sub(PASSAGE), 0.07).mul(seul(ANNEAU)).mul(0.6);
  const grandeur = poids.mul(poids).mul(seul(ANNEAU)).mul(0.5); // visible même quand rien ne bouge
  return assembler(morceaux, valeur.add(calcul).mul(vivant).add(grandeur), seul(ANNEAU), cote);
}
