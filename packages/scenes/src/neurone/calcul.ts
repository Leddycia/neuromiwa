// Le calcul du neurone artificiel, réglé par le visiteur : chaque entrée est multipliée par son poids, tout est additionné, puis une règle simple donne le résultat. Calcul pur, sans 3D.
// La règle est ReLU, max(somme, 0) (S85). Un vrai neurone artificiel ajoute aussi un nombre à la somme, le biais : la carte le dit, l'exemple s'en passe.
export interface Entree { readonly valeur: number; readonly poids: number }
export type Reglage = readonly Entree[];
export interface Calcul { readonly produits: readonly number[]; readonly somme: number; readonly resultat: number }

export const BORNES = { valeur: { min: 0, max: 1 }, poids: { min: -1, max: 1 } } as const;
export const PAS = 0.1;
export const DEPART: Reglage = [{ valeur: 0.8, poids: 0.9 }, { valeur: 0.5, poids: 0.4 }, { valeur: 0.6, poids: -0.7 }]; // un poids négatif dès le départ : on voit qu'une entrée peut aussi retrancher

type Cle = keyof typeof BORNES;
const CLES = ['valeur', 'poids'] as const satisfies readonly Cle[];
const propre = (nombre: number, decimales: number): number => Number(nombre.toFixed(decimales)) + 0; // ni 0,30000000000000004, ni −0

export function calculer(reglage: Reglage): Calcul {
  const produits = reglage.map(({ valeur, poids }) => propre(valeur * poids, 2));
  const somme = propre(produits.reduce((total, p) => total + p, 0), 2);
  return { produits, somme, resultat: Math.max(0, somme) };
}

export function changer(reglage: Reglage, rang: number, cle: Cle, nombre: number): Reglage {
  const { min, max } = BORNES[cle];
  const borne = propre(Math.min(max, Math.max(min, nombre)), 1);
  return reglage.map((e, i) => (i === rang ? { ...e, [cle]: borne } : e));
}

// Le réglage voyage jusqu'à la 3D sous forme de texte : « 0.8 0.9 0.5 0.4 0.6 -0.7 ».
export const ecrire = (reglage: Reglage): string => reglage.flatMap((e) => CLES.map((cle) => e[cle])).join(' ');
export function lire(texte: string): Reglage {
  const nombres = texte.split(' ').map(Number);
  const lu = DEPART.map((_, i) => ({ valeur: nombres[2 * i] ?? NaN, poids: nombres[2 * i + 1] ?? NaN }));
  const juste = nombres.length === 2 * DEPART.length && lu.every((e) => CLES.every((cle) => e[cle] >= BORNES[cle].min && e[cle] <= BORNES[cle].max));
  return juste ? lu : DEPART;
}
