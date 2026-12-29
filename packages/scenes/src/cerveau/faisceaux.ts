// Les grands faisceaux de fibres, calculés à partir d'une IRM de diffusion (pipeline/faisceaux). Chaque fibre est un ruban que la carte
// graphique tourne vers la caméra (fils.ts) : l'aspect d'un tube, pour quatre fois moins de triangles.
import { CatmullRomCurve3, Vector3 } from 'three/webgpu';
import type { Amas, Tranche } from './fils';
import LISTE from './pieces.json';

const POINTE = 0.12; // part de la fibre où elle s'amincit, à chaque bout
export const PERIODE_S = 4.5; // une onde par fibre, puis un repos
const FINESSE = 2; // morceaux entre deux points du fichier : de près, la fibre reste une courbe

export interface FichierFaisceaux {
  readonly points: number;
  readonly pas_mm: number;
  readonly faisceaux: readonly { readonly id: string; readonly nombre: number; readonly places: string }[];
}
export interface Faisceau { readonly id: string; readonly fibres: readonly (readonly Vector3[])[] }

const ATTENDUS = LISTE.filter((p) => p.famille === 'faisceau').map((p) => p.id);

// Le fichier : des entiers de 16 bits, trois par point, dans le repère de la scène.
export function decoderFaisceaux({ points, pas_mm: pas, faisceaux }: FichierFaisceaux): readonly Faisceau[] {
  const manquants = ATTENDUS.filter((id) => !faisceaux.some((f) => f.id === id));
  if (manquants.length > 0) throw new Error(`Faisceaux absents du fichier : ${manquants.join(', ')}`);
  return faisceaux.map(({ id, nombre, places }) => {
    const valeurs = new DataView(Uint8Array.from(atob(places), (c) => c.charCodeAt(0)).buffer);
    if (!(points > 1 && nombre > 0) || valeurs.byteLength !== nombre * points * 6) throw new Error(`Faisceau incomplet : ${id}`);
    const lire = (rang: number): number => valeurs.getInt16(rang * 2, true) * pas / 1000;
    return { id, fibres: Array.from({ length: nombre }, (_, n) => Array.from({ length: points }, (__, k) => {
      const rang = (n * points + k) * 3;
      return new Vector3(lire(rang), lire(rang + 1), lire(rang + 2));
    })) };
  });
}

// Hasard reproductible : les ondes sont les mêmes à chaque visite.
const tirer = (n: number): number => { const v = Math.sin(n * 78.233 + 1.7) * 43758.5453; return v - Math.floor(v); };

export function creerRubans(faisceaux: readonly Faisceau[]): { readonly amas: Amas; readonly tranches: ReadonlyMap<string, Tranche> } {
  const places: number[] = [];
  const sens: number[] = [];
  const reperes: number[] = []; // bord (-1 ou 1), épaisseur, chemin parcouru, départ de l'onde
  const index: number[] = [];
  const tranches = new Map<string, Tranche>();
  const tangente = new Vector3();
  for (const { id, fibres: relevees } of faisceaux) {
    const fibres = relevees.map((f) => new CatmullRomCurve3([...f]).getPoints((f.length - 1) * FINESSE));
    const debut = index.length;
    for (const fibre of fibres) {
      const depart = PERIODE_S * tirer(places.length);
      let chemin = 0;
      fibre.forEach((point, k) => {
        const avant = fibre[k - 1] ?? point;
        tangente.subVectors(fibre[k + 1] ?? point, avant).normalize();
        chemin += point.distanceTo(avant);
        const u = k / (fibre.length - 1);
        const epaisseur = Math.min(1, u / POINTE, (1 - u) / POINTE);
        const rang = places.length / 3;
        for (const bord of [-1, 1]) {
          places.push(point.x, point.y, point.z);
          sens.push(tangente.x, tangente.y, tangente.z);
          reperes.push(bord, epaisseur, chemin, depart);
        }
        if (k > 0) index.push(rang - 2, rang - 1, rang, rang, rang - 1, rang + 1);
      });
    }
    tranches.set(id, { debut, nombre: index.length - debut });
  }
  return { amas: { places, sens, reperes, index }, tranches };
}
