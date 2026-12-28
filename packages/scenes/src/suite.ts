// Un geste sans 3D, montré en images fixes l'une après l'autre. Partagé par la synapse et les canaux. Calcul pur.
export interface Etape { readonly id: string; readonly age: number } // âge : secondes depuis le départ, dans la scène en 3D
export interface Envoi { readonly rang: number; readonly encore: boolean } // rang : l'étape montrée, ou le nombre d'étapes quand tout est fini ; encore : un autre départ attend

export interface Suite {
  readonly enCours: (envoi: Envoi | null) => envoi is Envoi;
  readonly envoyer: (envoi: Envoi | null) => Envoi;
  readonly avancer: (envoi: Envoi) => Envoi;
  readonly oublierFinie: (envoi: Envoi | null) => Envoi | null;
}
// Ce que la page montre pour une échelle.
export interface Jeu extends Suite {
  readonly scene: string;
  readonly images: readonly string[]; // une par étape
  readonly repos: string | null; // null : l'image générale montre déjà la scène au repos
  readonly lieuDe: (envoi: Envoi) => string; // les mêmes clés que la scène en 3D
  readonly etapeMs: number;
}
const PREMIER: Envoi = { rang: 0, encore: false };

export function creerSuite(etapes: number): Suite {
  const enCours = (envoi: Envoi | null): envoi is Envoi => envoi !== null && envoi.rang < etapes;
  return {
    enCours,
    envoyer: (envoi) => (enCours(envoi) ? { ...envoi, encore: true } : PREMIER), // un appui ne coupe pas ce qui passe : comme en 3D, il prépare un seul autre départ
    avancer: (envoi) => {
      if (!enCours(envoi)) return envoi;
      if (envoi.rang + 1 < etapes) return { ...envoi, rang: envoi.rang + 1 };
      return envoi.encore ? PREMIER : { rang: etapes, encore: false };
    },
    oublierFinie: (envoi) => (enCours(envoi) ? envoi : null),
  };
}
export const imageDuJeu = (jeu: Jeu, envoi: Envoi | null): string | null => (envoi ? jeu.images[envoi.rang] ?? null : null);
