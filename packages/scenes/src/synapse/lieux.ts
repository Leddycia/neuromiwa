// La place des petites pièces, calculée avec la forme (pipeline/synapse/champ.py). En micromètres, l'origine au milieu du contact, y vers le bouton.
import { Quaternion, Vector3 } from 'three/webgpu';
import { creerHasard } from '../cerveau/fibres';
import LIEUX from './lieux.json';
import { VOIES } from './rythme';

type Triplet = readonly number[];
export const vecteur = ([x = 0, y = 0, z = 0]: Triplet): Vector3 => new Vector3(x, y, z);
export const RAYON_VESICULE = LIEUX.rayon;
export const ARRIMEES = LIEUX.arrimees;
export const ARRIVEE_UM = LIEUX.arrivee; // chemin de l'impulsion, du bout de l'axone jusqu'au contact
export const VESICULES = LIEUX.vesicules.map(vecteur);
export const OUVERTURES = LIEUX.ouvertures.map(vecteur); // vers la fente
export const RECEPTEURS = LIEUX.recepteurs.map(vecteur);
export const DEBOUT = LIEUX.debout.map(vecteur); // de l'épine vers la fente
export const FENTE = LIEUX.fente.map(vecteur);
const LARGEUR = LIEUX.largeur; // de la fente
export const TETE = 0.008; // les récepteurs dépassent de l'épine

export const voieDe = (vesicule: number): number => (vesicule < ARRIMEES ? vesicule % VOIES : -1);

export interface Molecule { readonly depart: Vector3; readonly detour: Vector3; readonly arrivee: Vector3; readonly voie: number; readonly retard: number }
const PROCHES = 9; // la plupart des molécules atteignent l'un des récepteurs les plus proches
const VOISINS = 18; // les autres s'égarent un peu plus loin
const PART_PROCHE = 0.75;
const RETARD_MAX = 0.55;
const FLOU = 0.012;

// Hauteur du milieu de la fente à cet endroit, d'après les récepteurs les plus proches et l'inclinaison de la membrane sous chacun.
export function hauteurDeLaFente(x: number, z: number): number {
  const proches = RECEPTEURS.map((p, i) => ({ p, n: DEBOUT[i] ?? new Vector3(0, 1, 0), ecart: Math.hypot(p.x - x, p.z - z) })).toSorted((a, b) => a.ecart - b.ecart).slice(0, 5);
  const avis = proches.map(({ p, n, ecart }) => ({ y: p.y + (LARGEUR / 2 - (x - p.x) * n.x - (z - p.z) * n.z) / n.y, poids: 1 / (ecart + 1e-3) ** 2 }));
  return avis.reduce((s, { y, poids }) => s + y * poids, 0) / avis.reduce((s, { poids }) => s + poids, 0);
}
// Le contact est courbe : tout droit, une molécule traverserait une membrane. À mi-chemin, sa route passe donc par le milieu de la fente.
function detourner(depart: Vector3, arrivee: Vector3): Vector3 {
  const milieu = depart.clone().add(arrivee).multiplyScalar(0.5);
  return milieu.setY(2 * hauteurDeLaFente(milieu.x, milieu.z) - milieu.y); // ce point tire la courbe : elle passe à mi-hauteur entre lui et la ligne droite
}

// Chaque vésicule libère ses molécules juste devant elle ; chacune gagne un récepteur, sans quitter la fente.
export function placerMolecules(parVesicule: number): readonly Molecule[] {
  const hasard = creerHasard(20261226);
  const large = (): number => (hasard() - 0.5) * 2 * FLOU;
  return VESICULES.slice(0, ARRIMEES).flatMap((centre, i) => {
    const sens = OUVERTURES[i] ?? new Vector3(0, -1, 0);
    const depart = centre.clone().addScaledVector(sens, RAYON_VESICULE + 0.004);
    const tries = RECEPTEURS.map((place, rang) => ({ place, rang })).toSorted((a, b) => a.place.distanceTo(depart) - b.place.distanceTo(depart));
    return Array.from({ length: parVesicule }, () => {
      const parmi = hasard() < PART_PROCHE ? PROCHES : VOISINS;
      const choix = tries[Math.floor(hasard() * parmi)] ?? tries[0];
      if (!choix) throw new Error('Aucun récepteur');
      const part = depart.clone().add(new Vector3(large(), 0, large()).multiplyScalar(0.7));
      const arrivee = choix.place.clone().addScaledVector(DEBOUT[choix.rang] ?? new Vector3(0, 1, 0), TETE).add(new Vector3(large(), 0, large()));
      return {
        depart: part, detour: detourner(part, arrivee), arrivee,
        voie: voieDe(i), retard: hasard() * RETARD_MAX,
      };
    });
  });
}

// À partir de quand un récepteur répond à chaque voie : il attend la première molécule qui l'atteint. Null : aucune ne vient.
export function retardsDe(recepteur: Vector3, molecules: readonly Molecule[]): readonly (number | null)[] {
  return Array.from({ length: VOIES }, (_, voie) => {
    const siennes = molecules.filter((m) => m.voie === voie && m.arrivee.distanceTo(recepteur) < TETE + 2 * FLOU);
    return siennes.length > 0 ? Math.min(...siennes.map((m) => m.retard)) : null;
  });
}

const HAUT = new Vector3(0, 1, 0);
export const redresser = (sens: Vector3): Quaternion => new Quaternion().setFromUnitVectors(HAUT, sens.clone().normalize());
