// Refait les images fixes du neurone (assets/affiches/neurone/*.webp) depuis le site construit, puis les inscrit au manifeste.
// Lancer depuis la racine, après la construction du site : node pipeline/neurone/affiches.mjs
import { refaireAffiches } from '../affiches.mjs';

await refaireAffiches({ scene: 'neurone', nom: 'du neurone', origine: 'tracé', instant: 64.4, cerveau: 'neurone au repos', machine: 'neurone artificiel' });
