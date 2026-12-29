// Le quiz, sans affichage : où mène une réponse, ce qui est déjà trouvé et ce qui vient ensuite.
import type { Question } from '@neuromiwa/content';
import type { Langue } from '@neuromiwa/content/langues';
import { adresse, ancreComparaison } from './adresses';

export const questionsDe = (questions: readonly Question[], scene: string): readonly Question[] => questions.filter((q) => q.scene === scene);
export const compter = (questions: readonly Question[], reussies: readonly string[]): number => questions.filter((q) => reussies.includes(q.id)).length;
// La première question sans bonne réponse. Tout est juste : on reprend au début.
export const manquante = (questions: readonly Question[], reussies: readonly string[]): number => Math.max(0, questions.findIndex((q) => !reussies.includes(q.id)));

// La prochaine vue où il manque une bonne réponse, en faisant le tour. Aucune : le quiz est terminé.
export function vueSuivante(questions: readonly Question[], vues: readonly string[], actuelle: string, reussies: readonly string[]): string | null {
  const depart = vues.indexOf(actuelle) + 1;
  const tour = [...vues.slice(depart), ...vues.slice(0, depart)];
  return tour.find((v) => questionsDe(questions, v).some((q) => !reussies.includes(q.id))) ?? null;
}

// Là où la réponse se lit : la carte d'une partie, ou une comparaison avec l'IA.
export const adresseReponse = (langue: Langue, { scene, vers }: Question): string =>
  ('partie' in vers ? adresse(langue, scene, vers.partie) : adresse(langue, scene) + ancreComparaison(vers.comparaison));
