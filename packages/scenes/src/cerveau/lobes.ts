// Les lobes du cortex : une étiquette par sommet des deux hémisphères (pipeline/lobes). La forme du modèle ne change pas, seulement sa couleur.
import { Box3, BufferAttribute, Color, Vector3, Vector4, type Mesh, type Node } from 'three/webgpu';
import { attribute, vec3 } from 'three/tsl';
import LISTE from './pieces.json';

export const ENSEMBLE_LOBES = 'lobes'; // les quatre lobes à la fois, chacun sa couleur
const NOMS = ['frontal', 'parietal', 'temporal', 'occipital'] as const; // étiquettes 1 à 4 ; 0 : aucun de ces lobes
const COTES: Readonly<Record<string, string>> = { 'hemisphere-gauche': 'gauche', 'hemisphere-droit': 'droit' };
const ATTRIBUT = 'lobes';
const OCTET = 255;

export interface FichierLobes {
  readonly lobes: readonly string[];
  readonly pieces: Readonly<Record<string, { readonly sommets: number; readonly lobes: string }>>;
}
export type Etiquettes = ReadonlyMap<string, Uint8Array>;

const nomDuLobe = (piece: string, rang: number): string => `lobe-${NOMS[rang] ?? ''}-${COTES[piece] ?? ''}`;
export const estUnLobe = (id: string | null): boolean => LISTE.some((p) => p.id === id && p.famille === 'lobe');

// Le fichier : des paires d'octets, « étiquette, combien de fois ».
export function decoderLobes({ lobes, pieces }: FichierLobes): Etiquettes {
  if (lobes.join() !== NOMS.join()) throw new Error(`Lobes inattendus : ${lobes.join(', ')}`);
  return new Map(Object.keys(COTES).map((piece): [string, Uint8Array] => {
    const fiche = pieces[piece];
    if (!fiche) throw new Error(`Lobes absents pour ${piece}`);
    const paires = Uint8Array.from(atob(fiche.lobes), (c) => c.charCodeAt(0));
    const etiquettes = new Uint8Array(fiche.sommets);
    let rang = 0;
    for (let i = 0; i + 1 < paires.length; i += 2) {
      const [etiquette = 0, nombre = 0] = [paires[i], paires[i + 1]];
      if (etiquette > NOMS.length) throw new Error(`Lobe inconnu dans ${piece}`);
      etiquettes.fill(etiquette, rang, rang + nombre);
      rang += nombre;
    }
    if (rang !== fiche.sommets) throw new Error(`Lobes incomplets pour ${piece}`);
    return [piece, etiquettes];
  }));
}

// Toutes les pièces externes partagent une matière : chacune reçoit donc l'attribut, même vide.
export function marquerLobes(maille: Mesh, etiquettes: Uint8Array | undefined): void {
  const sommets = maille.geometry.getAttribute('position').count;
  if (etiquettes && etiquettes.length !== sommets) throw new Error(`Les lobes ne vont pas avec ce modèle : ${etiquettes.length} étiquettes pour ${sommets} sommets`);
  const parts = new Uint8Array(sommets * NOMS.length);
  etiquettes?.forEach((etiquette, i) => { if (etiquette > 0) parts[i * NOMS.length + etiquette - 1] = OCTET; });
  maille.geometry.setAttribute(ATTRIBUT, new BufferAttribute(parts, NOMS.length, true));
}

// Aucun lobe à colorer. Écrit en entier : par défaut, un Vector4 vaut (0, 0, 0, 1), et le lobe occipital resterait coloré.
export const sansLobe = (): Vector4 => new Vector4(0, 0, 0, 0);

// Les lobes à colorer sur une pièce, pour ce choix.
export function masqueDe(choix: string | null, piece: string): Vector4 {
  const garder = (rang: number): number => (choix === ENSEMBLE_LOBES || choix === nomDuLobe(piece, rang) ? 1 : 0);
  return estUnLobe(choix) && piece in COTES ? new Vector4(garder(0), garder(1), garder(2), garder(3)) : sansLobe();
}

// Ce que voit la carte graphique : la couleur des lobes choisis, et la part de chaque point qui leur revient.
export function teinter(masque: Node<'vec4'>): { readonly couleur: Node<'vec3'>; readonly part: Node<'float'> } {
  const parts = attribute<'vec4'>(ATTRIBUT, 'vec4').mul(masque);
  const couleurs = NOMS.map((nom) => new Color(LISTE.find((p) => p.id === `lobe-${nom}-gauche`)?.couleur));
  const [frontal, parietal, temporal, occipital] = couleurs.map(({ r, g, b }) => vec3(r, g, b));
  if (!frontal || !parietal || !temporal || !occipital) throw new Error('Couleur de lobe absente');
  return {
    couleur: frontal.mul(parts.x).add(parietal.mul(parts.y)).add(temporal.mul(parts.z)).add(occipital.mul(parts.w)),
    part: parts.x.add(parts.y).add(parts.z).add(parts.w),
  };
}

// Le lobe d'un sommet touché. Null : l'insula, ou la face interne là où il n'y a pas de cortex.
export function lobeDe(piece: string, etiquettes: Etiquettes, sommet: number): string | null {
  const etiquette = etiquettes.get(piece)?.[sommet] ?? 0;
  return etiquette > 0 ? nomDuLobe(piece, etiquette - 1) : null;
}

export function boiteDuLobe(id: string, mailles: ReadonlyMap<string, Mesh>, etiquettes: Etiquettes): Box3 {
  const boite = new Box3();
  const point = new Vector3();
  for (const [piece, siennes] of etiquettes) {
    const maille = mailles.get(piece);
    if (!maille) continue;
    const places = maille.geometry.getAttribute('position');
    siennes.forEach((etiquette, i) => {
      if (etiquette > 0 && (id === ENSEMBLE_LOBES || id === nomDuLobe(piece, etiquette - 1))) boite.expandByPoint(maille.localToWorld(point.fromBufferAttribute(places, i)));
    });
  }
  return boite;
}
