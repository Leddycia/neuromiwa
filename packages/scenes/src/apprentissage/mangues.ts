// L'essai « Entraîner une IA », sans 3D : des mangues inventées, un neurone qui apprend à les trier, et le dessin de ce qu'il a compris. Calcul pur.
// Le même calcul existe en Python (calculs/apprentissage), et un essai compare les deux.
import { apprendre, erreurMoyenne, repondre, sommer, type Exemple, type NeuroneAEntrainer } from '@neuromiwa/sim';

export interface Mangue { readonly couleur: number; readonly souplesse: number; readonly mure: boolean } // de 0 (verte, dure) à 1 (orange, souple)
export type Place = Omit<Mangue, 'mure'>;
export interface Etape { readonly neurone: NeuroneAEntrainer; readonly erreur: number }

// La règle inventée pour l'essai : la souplesse compte deux fois plus que la couleur. L'IA ne la reçoit jamais.
export const mureSelonLaRegle = ({ couleur, souplesse }: Place): boolean => couleur + 2 * souplesse > 1.5;
const juger = (couleur: number, souplesse: number): Mangue => ({ couleur, souplesse, mure: mureSelonLaRegle({ couleur, souplesse }) });

export const JEUX = ['justes', 'deux', 'faux'] as const;
export type Jeu = typeof JEUX[number];
const DOUZE = [
  juger(0.15, 0.2), juger(0.4, 0.15), juger(0.7, 0.1), juger(0.9, 0.2), juger(0.24, 0.44), juger(0.56, 0.36),
  juger(0.1, 0.6), juger(0.9, 0.45), juger(0.65, 0.6), juger(0.34, 0.76), juger(0.15, 0.9), juger(0.8, 0.85),
];
const DEUX = [0, 7]; // une mangue pas mûre et une mûre
const INVERSEES = [1, 4, 8, 11]; // celles dont la réponse donnée est fausse
export const EXEMPLES: Readonly<Record<Jeu, readonly Mangue[]>> = {
  justes: DOUZE,
  deux: DOUZE.filter((_, i) => DEUX.includes(i)),
  faux: DOUZE.map((m, i) => (INVERSEES.includes(i) ? { ...m, mure: !m.mure } : m)),
};
export const NOUVELLES: readonly Mangue[] = Array.from({ length: 100 }, (_, i) => juger((Math.floor(i / 10) + 0.5) / 10, ((i % 10) + 0.5) / 10)); // jamais montrées à l'IA
export const MAX_EXEMPLES = 40;
export const ajouter = (mangues: readonly Mangue[], nouvelle: Mangue): readonly Mangue[] => (mangues.length < MAX_EXEMPLES ? [...mangues, nouvelle] : mangues);

export const DEPART: NeuroneAEntrainer = { poids: [-1, -2], biais: 1 }; // toujours le même, pour que l'essai se répète
export const PAS = 2; // avec des entrées entre 0 et 1, l'erreur ne remonte jamais tant qu'il reste sous 8/3
export const CORRECTIONS = 200;

const entreesDe = ({ couleur, souplesse }: Place): readonly number[] => [couleur, souplesse];
export function entrainer(mangues: readonly Mangue[]): readonly Etape[] {
  const exemples = mangues.map((m): Exemple => ({ entrees: entreesDe(m), bonne: m.mure ? 1 : 0 }));
  return apprendre(DEPART, exemples, PAS, CORRECTIONS).map((neurone) => ({ neurone, erreur: erreurMoyenne(neurone, exemples) }));
}

export function etapeA(etapes: readonly Etape[], correction: number): Etape {
  const etape = etapes[correction];
  if (!etape) throw new Error(`Correction inconnue : ${correction}`);
  return etape;
}

// La réponse de l'IA, et la part de 50 à 100 % qui dit à quel point elle penche pour ce groupe.
export function pencher(neurone: NeuroneAEntrainer, place: Place): { readonly mure: boolean; readonly part: number; readonly somme: number } {
  const [somme, reponse] = [sommer(neurone, entreesDe(place)), repondre(neurone, entreesDe(place))];
  return { mure: somme > 0, part: Math.max(reponse, 1 - reponse), somme };
}
export const compterJustes = (neurone: NeuroneAEntrainer, mangues: readonly Mangue[]): number => mangues.filter((m) => pencher(neurone, m).mure === m.mure).length;

// Le dessin : 100 unités de côté, la couleur vers la droite, la souplesse vers le haut.
type Point = readonly [number, number];
export const placer = ({ couleur, souplesse }: Place): { readonly x: number; readonly y: number } => ({ x: 100 * couleur, y: 100 * (1 - souplesse) });
const CARRE: readonly Point[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
const ecrire = (points: readonly Point[], fin = ''): string => (points.length < 2 ? '' : `M${points.map(([couleur, souplesse]) => { const { x, y } = placer({ couleur, souplesse }); return `${x.toFixed(2)} ${y.toFixed(2)}`; }).join('L')}${fin}`);

// Coupe le carré le long de la frontière, là où l'IA hésite entre les deux réponses.
export function partager(neurone: NeuroneAEntrainer): { readonly mures: string; readonly vertes: string; readonly frontiere: string } {
  const cotes = CARRE.map((a, i) => {
    const b = CARRE[(i + 1) % CARRE.length] ?? a;
    const [va, vb] = [sommer(neurone, a), sommer(neurone, b)];
    const part = va / (va - vb);
    const coupe: Point | null = va > 0 === vb > 0 ? null : [a[0] + part * (b[0] - a[0]), a[1] + part * (b[1] - a[1])];
    return { a, va, coupe };
  });
  const zone = (mure: boolean): string => ecrire(cotes.flatMap(({ a, va, coupe }) => [...(va > 0 === mure ? [a] : []), ...(coupe ? [coupe] : [])]), 'Z');
  return { mures: zone(true), vertes: zone(false), frontiere: ecrire(cotes.flatMap(({ coupe }) => (coupe ? [coupe] : []))) };
}

// L'erreur ne fait que descendre : la première est la plus haute. Une seule échelle pour les trois jeux, une plus grande pour les pires exemples.
export const echelleDe = (etapes: readonly Etape[]): { readonly max: number; readonly reperes: readonly number[] } =>
  ((etapes[0]?.erreur ?? 0) < 1.2 ? { max: 1.2, reperes: [1, 0.5, 0] } : { max: 2.4, reperes: [2, 1, 0] });
export const hauteurDe = (erreur: number, max: number): number => 100 * (1 - erreur / max);
export const abscisseDe = (correction: number): number => (100 * correction) / CORRECTIONS;
export function ecrireErreurs(etapes: readonly Etape[]): string {
  const { max } = echelleDe(etapes);
  return `M${etapes.map(({ erreur }, n) => `${abscisseDe(n).toFixed(2)} ${hauteurDe(erreur, max).toFixed(2)}`).join('L')}`;
}
