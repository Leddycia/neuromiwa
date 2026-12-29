// Quand le signal passe dans chaque couche. L'ordre suit le schéma classique du circuit du cortex : 4, puis 3 et 2, puis 5, puis 6. La vitesse est choisie pour l'œil. Calcul pur.
export const COUCHES = 7; // six couches, puis la substance blanche
export const CYCLE_S = 11;
export const VITESSE = 0.42; // mm par seconde le long d'une branche ; un vrai signal va des milliers de fois plus vite
export const ECART_S = 0.9; // les neurones d'une même couche ne partent pas tous ensemble
export const PORTEE_MM = 0.85; // le signal faiblit en s'éloignant du corps cellulaire
export const DEPARTS: readonly number[] = [3.4, 2.7, 1.9, 0.5, 4.2, 5.4, 6.6]; // secondes dans le cycle, de la couche 1 à la substance blanche
export const ANCIEN = 60; // une durée assez longue pour que plus rien ne brille

// Depuis combien de temps le signal est parti dans cette couche. Avant le tout premier départ : très longtemps.
export function ageDuSignal(couche: number, instant: number): number {
  const depart = DEPARTS[couche - 1];
  if (depart === undefined) throw new Error(`Couche inconnue : ${couche}`);
  if (instant < depart) return ANCIEN;
  return (instant - depart) % CYCLE_S;
}
