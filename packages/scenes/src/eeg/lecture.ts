// L'EEG du site, sans 3D : l'extrait montré, les bandes d'ondes, leur force et le dessin de la courbe. Calcul pur.
import { analyser, forceDe, garder, type Bande, type Spectre } from '@neuromiwa/sim';
import extrait from './extrait.json'; // fabriqué par calculs/eeg/eeg.py : ne pas le modifier à la main

export const ETATS = ['fermes', 'ouverts'] as const; // les yeux
export type Etat = typeof ETATS[number];
export const NOMS = ['delta', 'theta', 'alpha', 'beta', 'gamma'] as const;
export type Nom = typeof NOMS[number];
export const BANDES = {
  delta: { bas: 0.5, haut: 4 }, theta: { bas: 4, haut: 8 }, alpha: { bas: 8, haut: 12 }, beta: { bas: 12, haut: 30 }, gamma: { bas: 30, haut: 45 },
} as const satisfies Readonly<Record<Nom, Bande>>;
export const FILTRES = ['toutes', ...NOMS] as const;
export type Filtre = typeof FILTRES[number];
const TOUTES: Bande = { bas: BANDES.delta.bas, haut: BANDES.gamma.haut };

const FREQUENCE = 128; // mesures par seconde
const PAS_UV = 0.1; // l'extrait est écrit en dixièmes de microvolt
export const FENETRE_S = 4; // ce que la courbe montre d'un coup
export const DUREE_S = extrait.fermes.length / FREQUENCE;
export const DERNIER_DEBUT_S = DUREE_S - FENETRE_S;

const parEtat = <T>(faire: (etat: Etat) => T): Readonly<Record<Etat, T>> => ({ fermes: faire('fermes'), ouverts: faire('ouverts') });
const SPECTRES: Readonly<Record<Etat, Spectre>> = parEtat((etat) => analyser(extrait[etat].map((v) => v * PAS_UV), FREQUENCE));

export const montrer = (etat: Etat, filtre: Filtre): Float64Array => garder(SPECTRES[etat], filtre === 'toutes' ? TOUTES : BANDES[filtre]); // en µV
export const FORCES: Readonly<Record<Etat, Readonly<Record<Nom, number>>>> = parEtat((etat) =>
  ({ delta: forceDe(SPECTRES[etat], BANDES.delta), theta: forceDe(SPECTRES[etat], BANDES.theta), alpha: forceDe(SPECTRES[etat], BANDES.alpha), beta: forceDe(SPECTRES[etat], BANDES.beta), gamma: forceDe(SPECTRES[etat], BANDES.gamma) }));
export const plusForte = (etat: Etat): Nom => NOMS.reduce((forte, nom) => (FORCES[etat][nom] > FORCES[etat][forte] ? nom : forte));
export const FORCE_MAX = Math.max(...ETATS.flatMap((e) => Object.values(FORCES[e])));

// Le dessin : 100 unités de côté. L'échelle ne change jamais, pour que toutes les ondes se comparent.
const COTE = 100;
export const LIMITE_UV = 120;
export const GRADUATIONS = { uv: [100, 50, 0, -50, -100], s: [0, 1, 2, 3, 4] } as const;
export const hauteurDe = (uv: number): number => (COTE * (LIMITE_UV - uv)) / (2 * LIMITE_UV);
export const abscisseDe = (s: number): number => (COTE * s) / FENETRE_S;
export function tracer(signal: ArrayLike<number>, debut: number): string {
  const premier = Math.round(debut * FREQUENCE);
  const points = Array.from({ length: FENETRE_S * FREQUENCE + 1 }, (_, i) => `${abscisseDe(i / FREQUENCE).toFixed(2)} ${hauteurDe(signal[premier + i] ?? signal[signal.length - 1] ?? 0).toFixed(2)}`);
  return `M${points.join('L')}`;
}

// La tension sous le doigt ou la souris. « part » : la place dans le cadre, de 0 à gauche à 1 à droite. L'instant est compté depuis le début de l'extrait.
export function lireA(signal: ArrayLike<number>, debut: number, part: number): { readonly s: number; readonly uv: number } {
  const s = Math.round(Math.max(0, Math.min(1, part)) * FENETRE_S * 10) / 10;
  const rang = Math.min(signal.length - 1, Math.round((debut + s) * FREQUENCE));
  return { s: debut + s, uv: signal[rang] ?? 0 };
}
