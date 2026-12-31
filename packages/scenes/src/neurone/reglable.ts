// Le neurone réglable, sans 3D : les curseurs, les essais proposés, ce que l'on constate et le dessin de la courbe. Calcul pur.
import { mesurer, MESURE, REPOS_MV, type Releve } from '@neuromiwa/sim';

export { MESURE } from '@neuromiwa/sim';
export type { Releve } from '@neuromiwa/sim';

export const REGLAGES = ['courant', 'duree', 'sodium', 'potassium'] as const;
export type Cle = typeof REGLAGES[number];
export type Reglage = Readonly<Record<Cle, number>>; // µA/cm², ms, puis deux pourcentages
export const BORNES = {
  courant: { min: 0, max: 30, pas: 1 },
  duree: { min: 1, max: 80, pas: 1 },
  sodium: { min: 0, max: 100, pas: 10 },
  potassium: { min: 20, max: 100, pas: 10 }, // plus bas, la membrane ne redescend plus : il n'y a plus d'impulsion à montrer
} as const satisfies Readonly<Record<Cle, { readonly min: number; readonly max: number; readonly pas: number }>>;

export const ESSAIS = {
  faible: { courant: 2, duree: 50, sodium: 100, potassium: 100 },
  bref: { courant: 10, duree: 2, sodium: 100, potassium: 100 },
  long: { courant: 10, duree: 50, sodium: 100, potassium: 100 },
  sodium: { courant: 10, duree: 50, sodium: 10, potassium: 100 },
  potassium: { courant: 0, duree: 50, sodium: 100, potassium: 50 },
} as const satisfies Readonly<Record<string, Reglage>>;
export type Essai = keyof typeof ESSAIS;
export const DEPART: Reglage = ESSAIS.long;

export const essaiDe = (reglage: Reglage): Essai | null =>
  (Object.keys(ESSAIS) as Essai[]).find((nom) => REGLAGES.every((cle) => ESSAIS[nom][cle] === reglage[cle])) ?? null;

export type Constat = 'repos' | 'faible' | 'bloque' | 'une' | 'plusieurs' | 'seul';
export interface Resultat { readonly releve: Releve; readonly constat: Constat; readonly sommet: number; readonly intervalle: number | null } // en mV ; en ms, entre deux impulsions, en moyenne
const RETARD_MS = 10; // une impulsion peut partir un peu après la fin d'un courant bref

const calculer = ({ courant, duree, sodium, potassium }: Reglage): Releve => mesurer({ courant, duree, sodium: sodium / 100, potassium: potassium / 100 });

function nommer(reglage: Reglage, { impulsions }: Releve): Constat {
  const { courant, duree, sodium } = reglage;
  if (impulsions.some((t) => courant === 0 || t < MESURE.debut || t > MESURE.debut + duree + RETARD_MS)) return 'seul';
  if (impulsions.length > 0) return impulsions.length === 1 ? 'une' : 'plusieurs';
  if (courant === 0) return 'repos';
  if (sodium === 100) return 'faible';
  const part = (essai: Partial<Reglage>): boolean => calculer({ ...reglage, ...essai }).impulsions.length > 0;
  // Deux preuves que les canaux sodium manquent : avec tous, une impulsion serait partie ; ou, avec si peu, même le courant le plus fort n'en déclenche aucune.
  return part({ sodium: 100 }) || !part({ courant: BORNES.courant.max, duree: BORNES.duree.max }) ? 'bloque' : 'faible';
}

export function constater(reglage: Reglage): Resultat {
  const releve = calculer(reglage);
  const [premiere, derniere] = [releve.impulsions[0], releve.impulsions.at(-1)];
  const intervalle = premiere === undefined || derniere === undefined || premiere === derniere ? null : (derniere - premiere) / (releve.impulsions.length - 1);
  return { releve, constat: nommer(reglage, releve), sommet: Math.max(...releve.tensions), intervalle };
}

// Le dessin : 100 unités de côté.
const COTE = 100;
const [BAS_MV, HAUT_MV] = [-90, 60];
export const GRADUATIONS = { mv: [40, 0, -40, -80], ms: [0, 20, 40, 60, 80, 100] } as const;
export const hauteurDe = (mv: number): number => (COTE * (HAUT_MV - mv)) / (HAUT_MV - BAS_MV);
export const abscisseDe = (ms: number): number => (COTE * ms) / MESURE.fin;
export const tracerMesure = ({ tensions, pas }: Releve): string =>
  `M${tensions.map((v, i) => `${abscisseDe(i * pas).toFixed(2)} ${hauteurDe(v).toFixed(2)}`).join('L')}`;

// La tension sous le doigt ou la souris. « part » : la place dans le cadre, de 0 à gauche à 1 à droite.
export function lireA({ tensions, pas }: Releve, part: number): { readonly ms: number; readonly mv: number } {
  const ms = Math.round(Math.max(0, Math.min(1, part)) * MESURE.fin);
  return { ms, mv: tensions[Math.round(ms / pas)] ?? REPOS_MV };
}
