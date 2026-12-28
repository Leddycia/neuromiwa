# Lot 10 : des canaux jusqu'aux atomes

**28/12/2026. Réussi sur ordinateur, pas encore mesuré sur le vrai Galaxy A16.** Le critère du plan est atteint : depuis le cerveau entier, on descend jusqu'aux atomes.

![Trois canaux dans la membrane d'un neurone, les atomes du filtre à potassium, et la même scène au format téléphone](preuves/lot10-molecules.jpg)

## Ce qui existe

La barre des vues compte une quatrième entrée, « Molécules ». Elle mène à trois protéines humaines, dans la membrane d'un neurone.

- **Les trois canaux** : le canal à sodium, le canal à potassium et le récepteur NMDA. Ils sont ouverts en coupe, pour voir le passage des ions. Ils restent face au visiteur quand il tourne autour.
- **« Envoyer une impulsion »** : le canal à sodium s'ouvre et des ions entrent, puis le canal à potassium s'ouvre et des ions sortent. Ensuite, du glutamate ouvre le récepteur NMDA. Chaque étape a son explication, en trois langues.
- **Le filtre à potassium** : 136 atomes, à leur place mesurée, et les ions potassium qui passent un par un. La règle affiche moins d'un nanomètre.
- **Côté IA** : un transistor, comparé au canal à sodium. Verdict : ressemblance partielle.
- **Sans 3D** : chaque partie a son image, et l'ouverture des canaux se voit en quatre images.

## Ce qui est mesuré, calculé, dessiné

- **Mesuré** : la place des atomes, au microscope électronique (6J8E, 9O10 et 7EOS, Protein Data Bank, CC0 1.0). La toxine ajoutée à 6J8E pour l'étude est retirée.
- **Calculé** : la surface des protéines et leur hauteur dans la membrane.
- **Dessiné** : les lipides, le trajet des ions, l'ouverture des canaux et le transistor. Les ions sont grossis de loin ; de près, ils ont leur vraie taille.
- **Réunis pour l'image** : dans un cerveau, ces trois protéines ne sont pas côte à côte. Le site le dit pendant le geste.

Les sources portent les numéros S125 à S133 dans la [bibliothèque](../../docs/07-bibliotheque.md). Fabrication : [pipeline/canaux](../../pipeline/canaux/README.md).

## Contrôles

| Contrôle | Résultat |
|---|---|
| Essais unitaires | 694 sur 694 ; 97 % des instructions couvertes |
| Fabrication des modèles (Python) | 9 essais sur 9 |
| Parcours dans Chrome, ordinateur et format téléphone | 414 réussis, 40 sautés, aucun échec ; fluidité jugée à part |
| Flashs, impulsions répétées comprises | Limite de 3 par seconde respectée |
| Poids de la page | 2,94 Mo sur ordinateur, 1,30 Mo sur téléphone |
| Triangles affichés | 851 288 sur ordinateur, 208 888 sur téléphone |
| Images de la version sans 3D | 134 images, 4,9 Mo en tout, 0,1 Mo au plus chacune |

**Plongée vers les molécules** (limite 60 ms par image), mesurée seule, PC au calme, sur la version réunie. Image la plus longue, sur trois passages : 18, 49 et 49 ms sur ordinateur ; 18, 20 et 19 ms en format téléphone. Avant la réunion, un passage sur six dépassait la limite (67 ms). Les deux autres plongées, mesurées une fois dans la même série : 33 ms au plus sur ordinateur, 18 ms en format téléphone. Quand d'autres programmes occupent le processeur, la limite est dépassée.

## Trouvé en contrôlant

| Défaut | Correction |
|---|---|
| Sur ordinateur, les ions qui traversent ne s'affichaient pas : neuf listes de nombres par objet, la carte graphique en lit huit | Nombres regroupés par quatre. Les essais de navigateur échouent si l'erreur revient |
| Quand l'écran tournait, la scène gardait la distance de l'ancien format | Le point regardé ne dépend plus de l'orientation, et le moteur suit la distance demandée par la scène. Vérifié par un essai |
| Sur téléphone, le texte d'explication touchait les canaux | La scène est plus haute sur un écran étroit. Vérifié par un essai |
| Sur un petit téléphone couché (moins de 740 points de large), l'explication de la synapse couvrait le réglage de la force. Ce défaut datait d'avant ce lot | Elle s'élargit jusqu'au titre, donc elle est moins haute. Vérifié par un essai |
| La barre des vues était prévue pour trois entrées | Elle en porte quatre sans toucher le titre ni les Réglages, vérifié sur neuf formats, de 320 à 1 280 points de large |
| Sans 3D, sur un écran court, l'explication couvrait les canaux | L'image est calée en bas, et les icônes suivent ce calage, pour la synapse aussi. Vérifié par un essai |
| Les électrons du transistor étaient sur sa face cachée | Ils sont sur les deux faces |
| Les atomes du filtre pâlissaient quand on choisissait le canal à potassium | Ils restent nets. Trouvé par une relecture indépendante du code |
| Au clavier, changer de vue avec une partie choisie menait sur le bouton de la liste, pas sur la visite | Le clavier arrive sur la visite, une fois la page affichée. Vérifié par un essai |
| La carte du miroir proposait d'en « voir une autre (1 sur 1) » alors que cette vue n'en a qu'une | Le bouton n'apparaît que s'il y a une autre comparaison. Vérifié par un essai |

## Ce qui reste

- **Mesurer sur le vrai A16**, téléphone froid, d'abord devant les canaux, puis après la descente complète : les quatre échelles visitées restent alors en mémoire.
