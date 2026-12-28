// Refait les images fixes des canaux (assets/affiches/canaux/*.webp) depuis le site construit, puis les inscrit au manifeste.
// Lancer depuis la racine, après la construction du site : node pipeline/canaux/affiches.mjs
import { refaireAffiches } from '../affiches.mjs';

await refaireAffiches({ scene: 'canaux', nom: 'des canaux', origine: 'structures', licence: 'CC0 1.0', instant: 74.6, cerveau: 'canaux fermés, au repos', machine: 'transistor' });
