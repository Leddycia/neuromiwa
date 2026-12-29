// Les fichiers du cerveau, sans aucune 3D : la scène les charge, et l'accueil les prépare pendant qu'on le lit.
import type { Niveau } from '@neuromiwa/engine/qualite';

export const DOSSIER_CERVEAU = 'cerveau-v2';
export const BUSTE = 'buste-20k.glb'; // l'entrée, jouée à la première visite
export const MODELES = { mobile: 'cerveau-150k.glb', bureau: 'cerveau-300k.glb' } as const satisfies Record<Niveau, string>;
export const FICHIERS_CERVEAU: Readonly<Record<Niveau, readonly string[]>> = {
  mobile: ['proximite.json', 'faisceaux.json', 'arteres.json', MODELES.mobile, 'cavite-2k.webp', 'tissu-2k.webp', 'machine-2k.webp'],
  bureau: ['proximite.json', 'faisceaux.json', 'arteres.json', MODELES.bureau, 'cavite-4k.webp', 'tissu-4k.webp', 'machine-4k.webp'],
};
