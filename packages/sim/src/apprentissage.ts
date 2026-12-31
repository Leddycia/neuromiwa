// Un neurone artificiel qui apprend à ranger des exemples en deux groupes. Calcul pur : une réponse, une erreur, une correction.
export interface NeuroneAEntrainer { readonly poids: readonly number[]; readonly biais: number }
export interface Exemple { readonly entrees: readonly number[]; readonly bonne: 0 | 1 } // bonne : la bonne réponse

const moyenne = (valeurs: readonly number[]): number => valeurs.reduce((total, v) => total + v, 0) / valeurs.length;

export function sommer({ poids, biais }: NeuroneAEntrainer, entrees: readonly number[]): number {
  if (entrees.length !== poids.length) throw new Error(`${poids.length} entrées attendues, ${entrees.length} reçues`);
  return entrees.reduce((somme, entree, i) => somme + entree * (poids[i] ?? 0), biais);
}
export const repondre = (neurone: NeuroneAEntrainer, entrees: readonly number[]): number => 1 / (1 + Math.exp(-sommer(neurone, entrees))); // entre 0 et 1

// L'entropie croisée : proche de 0 quand la réponse est juste et nette, de plus en plus grande quand elle est nettement fausse.
export function erreurMoyenne(neurone: NeuroneAEntrainer, exemples: readonly Exemple[]): number {
  if (exemples.length === 0) throw new Error('Il faut au moins un exemple');
  return moyenne(exemples.map(({ entrees, bonne }) => {
    const contre = bonne === 1 ? -sommer(neurone, entrees) : sommer(neurone, entrees); // positif : du mauvais côté
    return Math.max(contre, 0) + Math.log1p(Math.exp(-Math.abs(contre)));
  }));
}

// Chaque poids recule de l'écart « réponse moins bonne réponse », multiplié par son entrée : c'est la pente de l'erreur.
export function corriger(neurone: NeuroneAEntrainer, exemples: readonly Exemple[], pas: number): NeuroneAEntrainer {
  const ecarts = exemples.map((e) => ({ ...e, ecart: repondre(neurone, e.entrees) - e.bonne }));
  return {
    poids: neurone.poids.map((p, i) => p - pas * moyenne(ecarts.map((e) => e.ecart * (e.entrees[i] ?? 0)))),
    biais: neurone.biais - pas * moyenne(ecarts.map((e) => e.ecart)),
  };
}

// Le neurone de départ, puis le neurone après chaque correction.
export function apprendre(depart: NeuroneAEntrainer, exemples: readonly Exemple[], pas: number, corrections: number): readonly NeuroneAEntrainer[] {
  const suite = [depart];
  for (let neurone = depart; suite.length <= corrections;) { neurone = corriger(neurone, exemples, pas); suite.push(neurone); }
  return suite;
}
