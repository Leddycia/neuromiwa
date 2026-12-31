import type { Langue } from '@neuromiwa/content';
import type { Reglage } from '@neuromiwa/scenes/calcul';
import type { Etape } from '@neuromiwa/scenes/mangues';

// Le créole haïtien écrit les nombres comme le français ; les navigateurs ne connaissent pas tous « ht ».
const FORMATS: Readonly<Record<Langue, string>> = { fr: 'fr', ht: 'fr', en: 'en' };
export const nombre = (langue: Langue, valeur: number, decimales = 0): string =>
  new Intl.NumberFormat(FORMATS[langue], { minimumFractionDigits: decimales, maximumFractionDigits: Math.max(decimales, 1) }).format(valeur);
// Un nombre qui peut être négatif : le vrai signe moins, et non un trait d'union. Un zéro n'a pas de signe.
export const relatif = (langue: Langue, valeur: number, decimales: number): string => nombre(langue, valeur, decimales).replace(/^-(?=[0.,]+$)/, '').replace('-', '−');

// « 0,8 × 0,9 + 0,5 × 0,4 − 0,6 × 0,7 = 0,50 » : un poids négatif se lit comme une soustraction. Un produit ne se coupe jamais en fin de ligne.
const signer = (valeur: number, premier: boolean): string => (valeur < 0 ? (premier ? '−' : '−\u00a0') : premier ? '' : '+\u00a0');
const produits = (langue: Langue, reglage: Reglage, decimales: number): string =>
  reglage.map(({ valeur, poids }, i) => `${signer(poids, i === 0)}${nombre(langue, valeur, decimales)}\u00a0×\u00a0${nombre(langue, Math.abs(poids), decimales)}`).join(' ');
export const ecrireCalcul = (langue: Langue, reglage: Reglage, somme: number): string => `${produits(langue, reglage, 1)} =\u00a0${relatif(langue, somme, 2)}`;
// Avec un biais, et des poids appris qui ont beaucoup de décimales : le total est arrondi, d'où « ≈ ».
export const ecrireSomme = (langue: Langue, { poids, biais }: Etape['neurone'], entrees: readonly number[], somme: number): string =>
  `${produits(langue, poids.map((p, i) => ({ valeur: entrees[i] ?? 0, poids: p })), 2)} ${signer(biais, false)}${nombre(langue, Math.abs(biais), 2)} ≈\u00a0${relatif(langue, somme, 1)}`;
