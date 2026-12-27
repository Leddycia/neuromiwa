// Le geste du neurone sans aucune 3D : le visiteur envoie des entrées, la même simulation calcule la réponse, et la page en dessine la courbe.
// Calcul pur : les mêmes gestes donnent toujours la même courbe. Temps en millisecondes du neurone ; à l'écran, une seconde vaut une milliseconde.
import { creerNeurone, REPOS_MV } from '@neuromiwa/sim';
import { entreeDuVisiteur } from './rythme';

export interface Serie { readonly debut: number; readonly departs: readonly number[] } // début : instant du premier geste ; départs : comptés depuis lui
export interface Reponse {
  readonly pas: number; // entre deux tensions
  readonly tensions: readonly number[]; // au corps cellulaire, en mV
  readonly arrivees: readonly number[]; // quand chaque entrée atteint le corps cellulaire
  readonly impulsion: number | null; // l'instant où le seuil est franchi
}

export const DUREE_MS = 10; // le temps qu'une impulsion passe et que la membrane revienne au repos
const PAS_MS = 0.05;
const SERIE_MS = 4; // au-delà, un nouveau geste commence une autre série : comme dans la scène en 3D
const DERNIERE_MS = 6; // plus tard, on n'aurait plus la place de voir la réponse
const [BAS_MV, HAUT_MV] = [-85, 50]; // le cadre du dessin
const COTE = 100; // du dessin, en unités

export function ajouterEntree(serie: Serie | null, instant: number): Serie {
  const depart = serie ? instant - serie.debut : 0;
  const dernier = serie?.departs.at(-1) ?? 0;
  if (!serie || depart - dernier > SERIE_MS || depart > DERNIERE_MS) return { debut: instant, departs: [0] };
  return { ...serie, departs: [...serie.departs, depart] };
}

export function repondre(departs: readonly number[]): Reponse {
  const neurone = creerNeurone();
  const arrivees = departs.map((depart, rang) => entreeDuVisiteur(depart, rang).arrivee);
  arrivees.forEach((instant) => { neurone.recevoir({ instant }); });
  const mesures = Array.from({ length: Math.round(DUREE_MS / PAS_MS) + 1 }, (_, i) => {
    neurone.avancerJusqua(i * PAS_MS);
    return { tension: neurone.tension(), impulsions: neurone.impulsions() };
  });
  const rang = mesures.findIndex((m) => m.impulsions > 0);
  return { pas: PAS_MS, tensions: mesures.map((m) => m.tension), arrivees, impulsion: rang < 0 ? null : rang * PAS_MS };
}

// Ce que la page annonce à cet instant : les mêmes clés que la scène en 3D.
export const lieuDe = ({ impulsion }: Reponse, instant: number): 'somme' | 'impulsion' => (impulsion !== null && instant >= impulsion ? 'impulsion' : 'somme');

const hauteur = (mv: number): number => COTE * (1 - (mv - BAS_MV) / (HAUT_MV - BAS_MV));
export const NIVEAU_REPOS = hauteur(REPOS_MV);
export const abscisse = (ms: number): number => (COTE * ms) / DUREE_MS;

// Où en est la courbe à cet instant : le point qui avance avec elle.
export function pointe({ tensions, pas }: Reponse, instant: number): { readonly x: number; readonly y: number } {
  const ms = Math.max(0, Math.min(DUREE_MS, instant));
  return { x: abscisse(ms), y: hauteur(tensions[Math.round(ms / pas)] ?? REPOS_MV) };
}

export const tracer = ({ tensions, pas }: Reponse): string =>
  `M${tensions.map((v, i) => `${Number(abscisse(i * pas).toFixed(2))} ${Number(hauteur(v).toFixed(2))}`).join('L')}`;
