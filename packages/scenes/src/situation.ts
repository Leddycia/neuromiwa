// Le repère « Vous êtes ici » : un petit cerveau vu de son côté droit, l'avant à droite (pipeline/situation). Données sans aucune 3D.
import DESSIN from './situation.json';

export interface Zone { readonly trace: string; readonly milieu: PlaceDessin }
export interface PlaceDessin { readonly u: number; readonly v: number } // en millimètres : vers l'avant, vers le bas
const [gauche = 0, haut = 0, largeur = 0, hauteur = 0] = DESSIN.cadre;
export const CADRE = { gauche, haut, largeur, hauteur } as const;
const TRACES: Readonly<Record<string, { readonly trace: string; readonly milieu: readonly number[] }>> = DESSIN.zones;
const CORTEX = 'cortex';

// Une partie du cerveau, et la zone du dessin où elle se trouve. De côté, la gauche et la droite se superposent.
export function zoneDe(partie: string): Zone {
  const nom = partie.replace(/-(gauche|droit)$/, '');
  const { trace, milieu: [u = 0, v = 0] } = TRACES[nom] ?? TRACES[CORTEX] ?? { trace: '', milieu: [] };
  return { trace, milieu: { u, v } };
}

// Une place dans la scène du cerveau, en mètres, et le même point sur le dessin.
export const surLeDessin = ({ y, z }: { readonly y: number; readonly z: number }): PlaceDessin => ({ u: -z * 1000, v: -y * 1000 });

// D'où vient le tissu des autres vues. Le fragment de cortex et la synapse viennent d'un lobe temporal ; pour le neurone, on sait seulement
// qu'il vient du cortex, et les trois protéines sont réunies pour l'image : aucun point précis ne peut être montré.
export interface Origine { readonly partie: string; readonly precise: boolean }
export const ORIGINES: Readonly<Record<string, Origine>> = {
  cortex: { partie: 'lobe-temporal', precise: true }, synapse: { partie: 'lobe-temporal', precise: true },
  neurone: { partie: CORTEX, precise: false }, canaux: { partie: CORTEX, precise: false },
};
