// Le calcul du graphique des deux groupes : une position sur l'axe, un tracé, une phrase. Rien ici ne dépend du navigateur.
import type { Etude, Groupes, Langue } from '@neuromiwa/content';
import { nombre } from './nombre';

export const VOLUME_DE_DEPART = 1200; // cm³, entre les deux moyennes des jeunes adultes
export const HAUTEUR = 100;
const SOMMET = 94; // la plus haute courbe ne touche pas le bord

export const dernierPas = ({ debut, fin, pas }: Groupes['axe']): number => (fin - debut) / pas;
export const pasDe = ({ debut, pas }: Groupes['axe'], volume: number): number => Math.round((volume - debut) / pas);
export const placeDe = (axe: Groupes['axe'], volume: number): number => (100 * (volume - axe.debut)) / (axe.fin - axe.debut); // en pour cent de la largeur

export const trait = (forme: readonly number[]): string => forme.map((h, i) => `${i ? 'L' : 'M'}${i} ${(HAUTEUR - (h * SOMMET) / 1000).toFixed(1)}`).join('');
export const surface = (forme: readonly number[]): string => `${trait(forme)}L${forme.length - 1} ${HAUTEUR}L0 ${HAUTEUR}Z`;

export const remplir = (modele: string, valeurs: Readonly<Record<string, string>>): string => modele.replace(/\{(\w+)\}/g, (_, cle: string) => valeurs[cle] ?? '');

export function phrasePour(modele: string, langue: Langue, axe: Groupes['axe'], etude: Etude, volume: number): string {
  const pas = pasDe(axe, volume);
  const part = (g: Etude['femmes']): string => nombre(langue, g.dessous[pas] ?? 0);
  return remplir(modele, { v: nombre(langue, volume), f: part(etude.femmes), h: part(etude.hommes) });
}
