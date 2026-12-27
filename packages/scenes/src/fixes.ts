// Où se trouve chaque structure sur son image fixe, quand il n'y a pas de 3D. Places relevées par pipeline/legere/images.mjs, sans aucune 3D ici.
import PLACES from './places-fixes.json';

export interface PlaceImage { readonly x: number; readonly y: number } // de 0 à 1, depuis le coin haut gauche
type Format = 'large' | 'etroite';
const TAILLES: Readonly<Record<Format, { readonly largeur: number; readonly hauteur: number }>> = { large: { largeur: 1280, hauteur: 800 }, etroite: { largeur: 384, hauteur: 832 } };
const ETROIT = 4 / 5; // comme dans le style du site : (max-aspect-ratio: 4/5)
const RELEVEES: Readonly<Record<string, Readonly<Record<string, Readonly<Record<Format, PlaceImage>>>>>> = PLACES;

export const aSonImage = (scene: string, id: string): boolean => RELEVEES[scene]?.[id] !== undefined;

// L'image couvre l'écran et déborde d'un côté : la place suit ce qui en reste visible. Null : cette structure n'a pas d'image.
export function placeSurImage(scene: string, id: string, largeur: number, hauteur: number): PlaceImage | null {
  const format: Format = largeur / hauteur <= ETROIT ? 'etroite' : 'large';
  const place = RELEVEES[scene]?.[id]?.[format];
  if (!place) return null;
  const image = TAILLES[format];
  const echelle = Math.max(largeur / image.largeur, hauteur / image.hauteur);
  return { x: 0.5 + ((place.x - 0.5) * image.largeur * echelle) / largeur, y: 0.5 + ((place.y - 0.5) * image.hauteur * echelle) / hauteur };
}
