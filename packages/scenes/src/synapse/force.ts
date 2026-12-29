// La force de la synapse, réglée par le visiteur : le nombre de récepteurs, la réponse de l'épine et, côté machine, le poids. Calcul pur, sans 3D.
// Que des récepteurs en plus rendent une synapse plus forte est établi (S123, S124). Leur nombre et ces valeurs, eux, sont choisis pour l'image.
export const FORCES = ['faible', 'moyenne', 'forte'] as const;
export type Force = typeof FORCES[number];
export const DEPART: Force = 'moyenne';

export interface Reglage {
  readonly recepteurs: number; // combien sont là, sur les 44 dessinés
  readonly reponse: number; // éclat du signal qui naît dans l'épine
  readonly poids: number; // côté machine : la valeur qui passe est multipliée par ce nombre
}
export const REGLAGES: Readonly<Record<Force, Reglage>> = {
  faible: { recepteurs: 13, reponse: 0.25, poids: 0.2 },
  moyenne: { recepteurs: 26, reponse: 0.65, poids: 0.5 },
  forte: { recepteurs: 44, reponse: 1.25, poids: 0.8 },
};
export const lireForce = (valeur: string): Force => FORCES.find((f) => f === valeur) ?? DEPART;

const VITESSE = 5; // par seconde : le changement se voit, sans se faire attendre
const PRES = 0.004;
// Une valeur glisse vers sa cible, puis s'y arrête exactement.
export function approcher(valeur: number, cible: number, duree: number, vitesse = VITESSE): number {
  const suite = cible + (valeur - cible) * Math.exp(-vitesse * duree);
  return Math.abs(suite - cible) < PRES ? cible : suite;
}

interface Place { readonly x: number; readonly y: number; readonly z: number }
// L'ordre d'apparition des récepteurs, de 1 à n : le premier au milieu du contact, puis toujours le plus éloigné des précédents.
// Une synapse faible en montre donc peu, mais répartis partout.
export function rangsDe(places: readonly Place[]): readonly number[] {
  const ecart = (a: Place, b: Place): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const meilleur = (note: (i: number) => number, parmi: readonly number[]): number => parmi.reduce((m, i) => (note(i) > note(m) ? i : m));
  const ranger = (ordre: readonly number[], reste: readonly number[]): readonly number[] => {
    if (reste.length === 0) return ordre;
    const isolement = (i: number): number => Math.min(...ordre.map((j) => ecart(places[i] as Place, places[j] as Place)));
    const suivant = meilleur(ordre.length === 0 ? (i) => -ecart(places[i] as Place, { x: 0, y: 0, z: 0 }) : isolement, reste);
    return ranger([...ordre, suivant], reste.filter((i) => i !== suivant));
  };
  const ordre = ranger([], places.map((_, i) => i));
  return places.map((_, i) => ordre.indexOf(i) + 1);
}
