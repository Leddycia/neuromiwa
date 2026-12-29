// Les grandes artères, relevées dans l'angiographie d'une autre personne puis placées dans ce cerveau (pipeline/arteres).
// De vrais tubes, à l'épaisseur mesurée : une artère se croise et se retourne, un ruban ne suffirait pas.
import { Vector3 } from 'three/webgpu';
import type { Amas, Tranche } from './fils';
import LISTE from './pieces.json';

export const ENSEMBLE = 'arteres'; // tout l'arbre ; dans le fichier, les troncs communs portent ce nom
const VALEURS = 4; // par point : trois pour la place, une pour le rayon

export interface FichierArteres {
  readonly pas_mm: number;
  readonly morceaux: readonly { readonly artere: string; readonly depart_mm: number; readonly complete?: boolean; readonly points: string }[];
}
export interface Morceau {
  readonly id: string;
  readonly depart: number; // chemin déjà fait par le sang depuis le cou, en mètres
  readonly places: readonly Vector3[];
  readonly rayons: readonly number[];
}

const ATTENDUES = LISTE.filter((p) => p.famille === 'artere').map((p) => p.id);
export const rangDe = (id: string): number => ATTENDUES.indexOf(id);

export function decoderArteres({ pas_mm: pas, morceaux }: FichierArteres): readonly Morceau[] {
  const manquantes = ATTENDUES.filter((id) => !morceaux.some((m) => m.artere === id));
  if (manquantes.length > 0) throw new Error(`Artères absentes du fichier : ${manquantes.join(', ')}`);
  return morceaux.map(({ artere, depart_mm: depart, points }) => {
    const valeurs = new DataView(Uint8Array.from(atob(points), (c) => c.charCodeAt(0)).buffer);
    const nombre = valeurs.byteLength / (VALEURS * 2);
    if (rangDe(artere) < 0 || !Number.isInteger(nombre) || nombre < 2) throw new Error(`Artère incomplète : ${artere}`);
    const lire = (point: number, k: number): number => valeurs.getInt16((point * VALEURS + k) * 2, true) * pas / 1000;
    const rangs = Array.from({ length: nombre }, (_, n) => n);
    return { id: artere, depart: depart / 1000, places: rangs.map((n) => new Vector3(lire(n, 0), lire(n, 1), lire(n, 2))), rayons: rangs.map((n) => lire(n, 3)) };
  });
}

interface Anneau { readonly centre: Vector3; readonly axe: Vector3; readonly rayon: number; readonly recul: number; readonly chemin: number }

// Les anneaux d'une artère : un par point, et deux de plus à chaque bout pour le fermer en arrondi. « recul » : part de la normale tournée vers l'axe.
function anneaux({ places, rayons, depart }: Morceau): readonly Anneau[] {
  let chemin = depart;
  const corps = places.map((centre, k): Anneau => {
    const avant = places[k - 1] ?? centre;
    chemin += centre.distanceTo(avant);
    return { centre, axe: new Vector3().subVectors(places[k + 1] ?? centre, avant).normalize(), rayon: rayons[k] ?? 0, recul: 0, chemin };
  });
  const fermer = (bout: Anneau | undefined, sens: 1 | -1): readonly Anneau[] => (bout ? [Math.SQRT1_2, 1].map((recul) => ({
    ...bout, centre: bout.centre.clone().addScaledVector(bout.axe, sens * recul * bout.rayon), rayon: bout.rayon * Math.sqrt(1 - recul ** 2), recul: sens * recul,
  })) : []);
  return [...fermer(corps[0], -1).toReversed(), ...corps, ...fermer(corps.at(-1), 1)];
}

export function creerTubes(morceaux: readonly Morceau[], cotes: number): { readonly amas: Amas; readonly tranche: Tranche } {
  const [places, sens, reperes, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (const morceau of morceaux) {
    const suite = anneaux(morceau);
    // Le premier côté glisse d'un anneau au suivant sans tourner : le tube ne se vrille pas.
    const cote = new Vector3(1, 0, 0).cross(suite[0]?.axe ?? new Vector3(0, 1, 0));
    if (cote.lengthSq() < 0.01) cote.set(0, 0, 1);
    suite.forEach(({ centre, axe, rayon, recul, chemin }, k) => {
      cote.addScaledVector(axe, -cote.dot(axe)).normalize();
      const autre = new Vector3().crossVectors(axe, cote);
      const premier = places.length / 3;
      for (let c = 0; c < cotes; c += 1) {
        const angle = (2 * Math.PI * c) / cotes;
        const dehors = new Vector3().addScaledVector(cote, Math.cos(angle)).addScaledVector(autre, Math.sin(angle));
        places.push(...centre.clone().addScaledVector(dehors, rayon).toArray());
        sens.push(...dehors.multiplyScalar(Math.sqrt(1 - recul ** 2)).addScaledVector(axe, recul).toArray());
        reperes.push(0, rayon, chemin, rangDe(morceau.id));
        if (k === 0) continue;
        const [ici, suivant] = [premier + c, premier + ((c + 1) % cotes)];
        index.push(ici - cotes, suivant - cotes, ici, ici, suivant - cotes, suivant);
      }
    });
  }
  return { amas: { places, sens, reperes, index }, tranche: { debut: 0, nombre: index.length } };
}
