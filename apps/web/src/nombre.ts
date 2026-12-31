import type { Langue } from '@neuromiwa/content';
import type { Reglage } from '@neuromiwa/scenes/calcul';

// Le créole haïtien écrit les nombres comme le français ; les navigateurs ne connaissent pas tous « ht ».
const FORMATS: Readonly<Record<Langue, string>> = { fr: 'fr', ht: 'fr', en: 'en' };
export const nombre = (langue: Langue, valeur: number, decimales = 0): string =>
  new Intl.NumberFormat(FORMATS[langue], { minimumFractionDigits: decimales, maximumFractionDigits: Math.max(decimales, 1) }).format(valeur);
// Un nombre qui peut être négatif : le vrai signe moins, et non un trait d'union. Un zéro n'a pas de signe.
export const relatif = (langue: Langue, valeur: number, decimales: number): string => nombre(langue, valeur, decimales).replace(/^-(?=[0.,]+$)/, '').replace('-', '−');

// « 0,8 × 0,9 + 0,5 × 0,4 − 0,6 × 0,7 = 0,50 » : un poids négatif se lit comme une soustraction. Un produit ne se coupe jamais en fin de ligne.
export function ecrireCalcul(langue: Langue, reglage: Reglage, somme: number): string {
  const termes = reglage.map(({ valeur, poids }, i) => {
    const signe = poids < 0 ? (i === 0 ? '−' : '−\u00a0') : i === 0 ? '' : '+\u00a0';
    return `${signe}${nombre(langue, valeur, 1)}\u00a0×\u00a0${nombre(langue, Math.abs(poids), 1)}`;
  });
  return `${termes.join(' ')} =\u00a0${relatif(langue, somme, 2)}`;
}
