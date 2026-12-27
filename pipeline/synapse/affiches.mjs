// Refait les images fixes de la synapse (assets/affiches/synapse/*.webp) depuis le site construit, puis les inscrit au manifeste.
// Lancer depuis la racine, après la construction du site : node pipeline/synapse/affiches.mjs
import { refaireAffiches } from '../affiches.mjs';

await refaireAffiches({ scene: 'synapse', nom: 'de la synapse', origine: 'relevé', instant: 63.2, cerveau: 'synapse au repos', machine: "poids d'un réseau artificiel" });
