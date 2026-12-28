# packages/scenes

Un dossier par scène : entrée, organe, réseaux, tissu, cellule, contact, molécule. Peut importer engine et sim. La liste des structures est dans `src/structures.ts`, sans 3D.

Fait : `cerveau` (échelle 1), `neurone` (échelle 2), `synapse` (échelle 3), `entree` (de la peau au cortex, jouée avant le cerveau) et `temoin`, scène vide qui sert aux essais.

`entree/trajet.ts` tient tout le déroulé : instants, gestes et caméra, sans affichage. `formes.ts` fait les maillages, `matieres.ts` les couleurs.

`synapse/` se lit dans cet ordre : `rythme.ts` (quand une impulsion part, sans affichage), `lieux.ts` (places relevées et trajets des molécules), `signaux.ts` et `matiere.ts` (couleurs et coupe), `acteurs.ts` (vésicules, molécules, récepteurs), `machine.ts` (le poids), `force.ts` et `forceVivante.ts` (la force choisie : récepteurs, réponse et poids), `index.ts` (l'assemblage). `artificiel.ts` donne le même aspect aux pièces artificielles de toutes les échelles.

**Lot** : 4 à 11
