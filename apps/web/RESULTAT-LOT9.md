# Lot 9 : changer la force d'une synapse

**28/12/2026. Réussi sur ordinateur, puis sur le vrai Galaxy A16 le 29/12/2026** : 42 images par seconde au plus bas, synapse forte comprise ([mesures](../../tests/telephone/RESULTAT.md)). C'est la troisième manipulation prévue, après « isoler une région » et « faire décharger le neurone ». Les autres morceaux du lot 9 (version sans 3D, carte « femmes et hommes ») étaient déjà faits.

![Synapse faible, synapse forte face au poids, et la même vue au format téléphone](preuves/lot9-force.jpg)

## Ce qui existe

Face à la synapse, à côté de « Envoyer une impulsion », le visiteur choisit une force : faible, moyenne ou forte.

- **Côté cerveau** : l'épine porte moins ou plus de récepteurs (13, 26 ou 44), et la même impulsion y fait naître une réponse plus ou moins vive. Une phrase l'explique pendant dix secondes.
- **Côté machine** : le même geste change le poids (0,2, 0,5 ou 0,8). Il s'affiche en bleu quand le miroir est ouvert, l'anneau brille plus ou moins, et la valeur qui sort change avec lui.
- **Sans 3D** : même réglage. Chaque force a ses images, au repos et pendant la transmission.
- **Sur téléphone** : le réglage tient sur la ligne du bouton, à partir de 360 pixels de large, dans les trois langues.

## Ce qui est établi, ce qui est choisi

- **Établi** : le nombre et l'efficacité des récepteurs AMPA règlent la force d'une synapse, dans les deux sens. Une petite épine fortement stimulée grossit et répond davantage (tissu de rongeur). Sources S123 et S124 de la [bibliothèque](../../docs/07-bibliotheque.md) ; pour S124, seul le résumé a été lu.
- **Choisi pour l'image** : le nombre de récepteurs, l'éclat de la réponse et les trois poids. Le site le dit pour les récepteurs, au réglage moyen. Il n'écrit nulle part qu'une synapse égale un poids.

## Contrôles

| Contrôle | Résultat |
|---|---|
| Essais unitaires | 595 sur 595 ; 97 % des instructions couvertes |
| Parcours dans Chrome, ordinateur et format téléphone | 290 réussis, 34 sautés, aucun échec |
| Flashs, changements de force répétés compris | Limite de 3 par seconde respectée |
| Plongées, mesurées seules (limite 60 ms par image) | La plus longue image dure de 18 à 31 ms |
| Images de la version sans 3D | 116 images, 4,2 Mo en tout, 0,1 Mo au plus chacune |

Deux séries ont d'abord échoué, processeur à 100 % à cause d'autres programmes : la plongée (61 et 79 ms), puis des essais du neurone, arrêtés par leur délai de 5 secondes. Tout est passé ensuite : la plongée une fois le PC calme, les essais du neurone dans une nouvelle série complète.

## Trouvé en contrôlant

| Défaut | Correction |
|---|---|
| Sur téléphone, les trois choix n'avaient pas de nom pour un lecteur d'écran | Chacun a le sien. Vérifié par un essai |
| « Un signal plus faible naît dans l'épine » contredisait le réglage « Forte » | « Plus faible que l'impulsion », en trois langues |
| Sans 3D, l'explication d'une transmission finie revenait dix secondes après un changement de force | Elle est oubliée. Vérifié par un essai |
| Sur téléphone sans 3D, le réglage et le poids disparaissaient quand le miroir était ouvert | Ils restent. Vérifié par un essai |

Les deux derniers viennent d'une relecture indépendante du code.

## Ce qui reste

- Sur un écran de 320 pixels de large, le réglage passe à la ligne en français et en créole, et l'explication couvre la fente.
- En force faible, les molécules visent aussi des places sans récepteur. Dans une vraie synapse, toutes n'en rencontrent pas non plus ; rien n'a été mesuré ici.
