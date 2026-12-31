// Ce que chaque page dit aux moteurs de recherche. Cela ne dépend que de l'adresse du site, pas de l'état des textes.
import type { Metadata } from 'next';

const SCENE_D_ESSAI = 'temoin';

// Un site sans adresse publique est un essai : il reste caché, comme la scène témoin, qui a sa page mais ne sert qu'aux essais.
export const consigne = (publique: boolean, scene?: string): Metadata['robots'] => (publique && scene !== SCENE_D_ESSAI ? undefined : { index: false, follow: false });
