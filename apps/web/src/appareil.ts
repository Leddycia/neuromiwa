// Ce que le navigateur dit de l'appareil et de sa connexion. Rien n'est envoyé : tout sert à choisir la qualité, sur place.
import type { Appareil } from '@neuromiwa/engine/qualite';

interface NavigateurEtendu extends Navigator { readonly deviceMemory?: number; readonly connection?: { readonly saveData?: boolean; readonly effectiveType?: string } }

export function lireAppareil(): Appareil {
  const n = navigator as NavigateurEtendu;
  return { tactile: matchMedia('(pointer: coarse)').matches, largeur: innerWidth, memoireGo: n.deviceMemory, economie: n.connection?.saveData ?? false };
}
export const connexionFaible = (): boolean => (navigator as NavigateurEtendu).connection?.effectiveType?.endsWith('2g') ?? false;
