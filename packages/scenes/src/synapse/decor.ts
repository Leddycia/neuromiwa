// Autour de la synapse : le même tissu que dans le cerveau, plus sombre. Les cellules voisines, vraies elles aussi, viennent avec le modèle.
import { Vector3, type Texture } from 'three/webgpu';
import { equirectUV, positionWorldDirection, screenUV, texture, uniform } from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { chargerPanorama, lireTissu, rendrePanorama } from '../panorama';
import type { Milieu } from './matiere';

const OMBRE_DU_FOND = 0.4;
export interface Decor {
  readonly milieu: Milieu;
  readonly couper: (part: number) => void;
  readonly part: () => number;
  readonly liberer: () => void;
}

export async function creerDecor({ scene, niveau, adresse }: Contexte): Promise<Decor> {
  const finesse = niveau === 'mobile' ? '2k' : '4k';
  const [tissu, circuits] = await Promise.all(['tissu', 'machine'].map((nom) => chargerPanorama(adresse(`../cerveau-v2/${nom}-${finesse}.webp`)))) as [Texture, Texture];
  const coupe = uniform(1);
  const lire = lireTissu(tissu);
  const milieu: Milieu = { fond: (direction) => lire(direction).mul(OMBRE_DU_FOND), cote: screenUV.x.lessThan(coupe), regard: uniform(new Vector3(0, 0, -1)) };
  scene.backgroundNode = milieu.cote.select(milieu.fond(positionWorldDirection), texture(circuits, equirectUV(positionWorldDirection)).rgb);
  return {
    milieu,
    part: () => coupe.value,
    couper: (part) => { coupe.value = part; },
    liberer: () => { scene.backgroundNode = null; [tissu, circuits].forEach(rendrePanorama); },
  };
}
