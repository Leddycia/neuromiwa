// Les corps cellulaires : leur vraie place, leur vraie taille et leur couche, lus dans un petit fichier. Calcul pur.
import { COUCHES } from './rythme';

export interface FichierCellules { readonly nombre: number; readonly origine_mm: readonly number[]; readonly pas_mm: readonly number[]; readonly rayon_pas_mm: number; readonly places: string; readonly rayons: string; readonly couches: string }
export interface Cellules { readonly nombre: number; readonly places: Float32Array; readonly couches: Float32Array } // places : x, y, z, rayon de chaque cellule, en mm
export interface Lieu { readonly x: number; readonly y: number; readonly z: number }
const HORS = 0.12; // mm : plus loin de toute cellule, on est sorti du fragment

// Des boucles simples : un ordinateur lit ici 49 173 cellules pendant que la caméra avance.
function octets(texte: string): Uint8Array<ArrayBuffer> {
  const brut = atob(texte);
  const lus = new Uint8Array(brut.length);
  for (let i = 0; i < brut.length; i += 1) lus[i] = brut.charCodeAt(i);
  return lus;
}

export function lireCellules({ nombre, origine_mm: origine, pas_mm: pas, rayon_pas_mm: pasRayon, places, rayons, couches }: FichierCellules): Cellules {
  const [lieux, tailles, rangs] = [octets(places), octets(rayons), octets(couches)];
  if (origine.length !== 3 || pas.length !== 3 || lieux.length !== nombre * 6 || tailles.length !== nombre || rangs.length !== nombre) throw new Error('Fichier des cellules incomplet');
  if (rangs.some((c) => c < 1 || c > COUCHES)) throw new Error('Cellule sans couche');
  const [vue, remplies] = [new DataView(lieux.buffer), new Float32Array(nombre * 4)];
  for (let i = 0; i < nombre; i += 1) {
    for (let axe = 0; axe < 3; axe += 1) remplies[i * 4 + axe] = (origine[axe] ?? 0) + vue.getUint16((i * 3 + axe) * 2, true) * (pas[axe] ?? 0);
    remplies[i * 4 + 3] = (tailles[i] ?? 0) * pasRayon;
  }
  return { nombre, places: remplies, couches: new Float32Array(rangs) };
}

// Le milieu de chaque couche : l'icône s'y pose.
export function milieux({ nombre, places, couches }: Cellules): readonly Lieu[] {
  const sommes = Array.from({ length: COUCHES }, () => [0, 0, 0, 0]);
  for (let i = 0; i < nombre; i += 1) {
    const somme = sommes[(couches[i] ?? 1) - 1];
    if (!somme) continue;
    for (let axe = 0; axe < 3; axe += 1) somme[axe] = (somme[axe] ?? 0) + (places[i * 4 + axe] ?? 0);
    somme[3] = (somme[3] ?? 0) + 1;
  }
  return sommes.map(([x = 0, y = 0, z = 0, n = 0]) => ({ x: x / Math.max(1, n), y: y / Math.max(1, n), z: z / Math.max(1, n) }));
}

// La couche touchée : celle de la cellule la plus proche du point visé, au milieu de l'épaisseur du fragment. Null : le doigt est à côté.
export function coucheTouchee({ nombre, places, couches }: Cellules, origine: Lieu, sens: Lieu): number | null {
  if (Math.abs(sens.z) < 0.05) return null; // vu par la tranche, rien à viser
  const avance = -origine.z / sens.z;
  if (avance <= 0) return null;
  const [x, y] = [origine.x + sens.x * avance, origine.y + sens.y * avance];
  let [mieux, choix]: [number, number | null] = [HORS * HORS, null];
  for (let i = 0; i < nombre; i += 1) {
    const ecart = ((places[i * 4] ?? 0) - x) ** 2 + ((places[i * 4 + 1] ?? 0) - y) ** 2;
    if (ecart < mieux) [mieux, choix] = [ecart, couches[i] ?? null];
  }
  return choix;
}
