// Où poser l'icône d'une comparaison, de chaque côté du miroir, ou d'un éclairage, au milieu du cerveau. Données sans aucune 3D : la page s'en sert aussi quand le modèle n'est pas là.
// x vers la droite, y vers le haut, depuis le centre de l'image. Une unité : la moitié du petit côté de l'écran.
import type { Face } from '@neuromiwa/engine';

export interface PlaceVue { readonly x: number; readonly y: number }
type Paire = Readonly<Record<Face, PlaceVue>>;
// Les deux places d'une paire se répondent de part et d'autre de la ligne.
const enFace = (x: number, y: number): Paire => ({ cerveau: { x: -x, y }, machine: { x, y } });

export const PLACES: Readonly<Record<string, Readonly<Record<string, Paire>>>> = {
  // Neurones et synapses sont partout dans le cortex ; les neurones à dopamine partent du tronc cérébral, en bas.
  cerveau: { neurone: enFace(0.57, 0.13), synapse: enFace(0.32, -0.19), dopamine: enFace(0.24, -0.51), attention: enFace(0.36, 0.44), 'femmes-et-hommes': enFace(0, 0.1) },
  cortex: { couche: enFace(0.3, 0) },
  neurone: { neurone: enFace(0, 0), impulsion: enFace(0.1, -0.5) },
  synapse: { synapse: enFace(0, 0), plasticite: enFace(0, -0.55) },
  canaux: { transistor: enFace(0.62, -0.1) },
};
