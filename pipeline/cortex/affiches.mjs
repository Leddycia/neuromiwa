// Refait les images fixes du cortex (assets/affiches/cortex/*.webp) depuis le site construit, puis les inscrit au manifeste.
// Lancer depuis la racine, après la construction du site : node pipeline/cortex/affiches.mjs
import { refaireAffiches } from '../affiches.mjs';

await refaireAffiches({ scene: 'cortex', nom: 'du cortex', origine: 'relevé H01', licence: 'CC BY 4.0', instant: 70.8, cerveau: 'couches du cortex, un signal dans la couche 5', machine: 'réseau à couches' });
