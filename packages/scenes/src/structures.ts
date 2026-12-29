// Données des structures, sans aucune 3D : la page s'en sert même si le modèle ne se charge pas.
import CANAUX from './canaux/pieces.json';
import LISTE from './cerveau/pieces.json';
import CORTEX from './cortex/pieces.json';
import NEURONE from './neurone/pieces.json';
import SYNAPSE from './synapse/pieces.json';

export interface Structure {
  readonly id: string;
  readonly couleur: string;
  readonly fidelite: 'mesure' | 'reconstruit' | 'schematique';
  readonly volumeCm3?: number;
  readonly cellules?: number; // corps cellulaires de cette couche, dans le fragment montré
  readonly longueurMm?: number; // toutes branches comprises, dans le neurone montré
  readonly famille?: string; // une artère et un faisceau de fibres ne viennent pas de la même image
}
export const STRUCTURES: Readonly<Record<string, readonly Structure[]>> = {
  cerveau: LISTE.map(({ id, volumeCm3, couleur, famille }) => ({ id, volumeCm3, couleur, famille, fidelite: famille === 'externe' ? 'mesure' : 'reconstruit' })),
  cortex: CORTEX.map(({ fidelite, ...reste }) => ({ ...reste, fidelite: fidelite as Structure['fidelite'] })),
  neurone: NEURONE.map(({ fidelite, ...reste }) => ({ ...reste, fidelite: fidelite as Structure['fidelite'] })),
  synapse: SYNAPSE.map(({ fidelite, ...reste }) => ({ ...reste, fidelite: fidelite as Structure['fidelite'] })),
  canaux: CANAUX.map(({ fidelite, ...reste }) => ({ ...reste, fidelite: fidelite as Structure['fidelite'] })),
  temoin: [],
};
