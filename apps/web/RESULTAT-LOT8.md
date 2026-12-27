# Lot 8 : la synapse

**26/12/2026. Réussi sur ordinateur.** [Mesuré sur le vrai Galaxy A16](../../tests/telephone/RESULTAT.md) le 27/12/2026 : 41,7 images par seconde au plus bas, pour un critère de 30. Quand le téléphone est très chaud, il descend entre 21 et 31.

![Du neurone à la synapse, sur ordinateur](preuves/lot8-plongee.jpg)
![La même visite, au format téléphone](preuves/lot8-telephone.jpg)

## Ce qui existe

Depuis le neurone, « Voir une synapse » fait plonger jusqu'au contact entre deux cellules. La page ne se recharge pas. On remonte par « Remonter au neurone », par le bouton Retour du navigateur, ou en dézoomant.

- **Une vraie synapse humaine.** Elle vient du cortex temporal d'une personne opérée de l'épilepsie, photographié au microscope électronique par Harvard et Google (jeu de données H01, CC BY 4.0). La forme du bouton, celle de l'épine, la place du contact et les cellules voisines sont celles du relevé.
- **Vue en coupe.** Les deux cellules sont ouvertes comme sur une planche d'anatomie, et la coupe suit le visiteur : la fente et les vésicules restent toujours visibles.
- **On déclenche une transmission.** « Envoyer une impulsion » : elle rejoint le bouton et s'y arrête, des vésicules s'ouvrent, des molécules traversent la fente, les récepteurs s'ouvrent, et un signal plus faible naît dans l'épine. Rien ne saute comme un éclair. L'écran dit que la scène est très ralentie.
- **Cinq cartes** : bouton, vésicules, fente, récepteurs, épine, avec leurs textes longs, en trois langues.
- **Le miroir continue ici.** Deux comparaisons : la synapse face au poids (ressemblance partielle), la plasticité face à l'entraînement (hypothèse débattue).
- **Mouvement réduit, sans 3D, sans script** : mêmes liens et mêmes cartes qu'aux autres échelles.

## Ce qui est dessiné

Le site le dit sur chaque carte et dans les crédits.

- Les vésicules, les récepteurs et les molécules : leur taille, leur place et leur nombre sont choisis pour l'image. Les molécules sont fortement grossies.
- La largeur de la fente : le découpage de H01 laisse environ 38 nm entre les deux contours. Nous les avons rapprochés à 16 nm, d'après une étude de synapses humaines (Yakoubi et al., 2019).
- Aucune taille de vésicule ou de récepteur n'est affichée : les sources lues portent sur des rongeurs.
- Les mitochondries ne sont pas représentées.

## Contrôles

| Contrôle | Résultat |
|---|---|
| Poids du modèle, critère du plan : moins de 2 Mo | 0,47 Mo sur téléphone, 1,37 Mo sur ordinateur |
| Tests unitaires | 494 sur 494 ; 97 % des instructions couvertes |
| Parcours dans Chrome, ordinateur et format téléphone | 232 réussis, 33 sautés, 1 échec sur 266 le 27/12/2026. L'échec venait de l'essai lui-même, la mesure des flashs pendant la plongée : sur un ordinateur occupé, elle finissait avant l'arrivée au neurone. L'essai charge maintenant le neurone d'abord : ses 9 parties passent, deux fois de suite, avec trois navigateurs |
| Plongée vers la synapse, sur cet ordinateur (limite 60 ms par image) | Réussi 3 fois sur 4 le 27/12/2026 : la plus longue image dure de 24 à 36 ms sur ordinateur et 18 ms au format téléphone. La quatrième mesure a dépassé d'une milliseconde (61 ms). D'autres programmes ont démarré pendant les quatre mesures, ce qui ne peut que les allonger |
| Flashs, appuis répétés compris | 1 par seconde au plus face à la synapse, jusqu'à 3 pendant la plongée, aucun rouge ; limite : 3 |
| Page de la synapse, transférée | 1,21 Mo au format téléphone (limite 3), 2,43 Mo sur ordinateur (limite 6) |
| Triangles | 185 113 sur téléphone (limite 300 000), 555 907 sur ordinateur (limite 1,5 million) |
| Construction du site avec un cache propre, comme sur Vercel | Réussie |

## Trouvé en contrôlant

| Défaut | Correction |
|---|---|
| Des molécules traversaient l'épine, jusqu'à 36 nm de profondeur, parce que la fente est courbe et leur route droite | Leur route suit la courbe de la fente. Mesuré avec les vraies surfaces : plus aucune n'y entre de plus de 2 nm. Une sur 200 effleure encore le bouton en le quittant. Vérifié par un test |
| Sur téléphone, le texte d'explication couvrait la fente au moment où les molécules la traversent | La scène est plus haute sur un écran étroit. Vérifié par un essai |
| En mouvement réduit, l'impulsion envoyée était ralentie sans que l'écran le dise, au neurone aussi | L'indication s'affiche pendant l'impulsion. Vérifié par un essai |
| « Texte seul » choisi pendant le chargement n'arrêtait pas tout : le modèle 3D était parfois téléchargé quand même. Défaut plus ancien que ce lot, à toutes les échelles | Plus aucun fichier 3D n'est demandé après ce choix. Vérifié par un essai à chaque échelle |

## Relecture du code

Une relecture indépendante a trouvé six points, dont un important. Cinq sont corrigés :

| Défaut | Correction |
|---|---|
| Quand l'écran tournait, la synapse restait trop grande ou trop petite | Le cadre s'adapte, quel que soit le point visé. Vérifié par un essai |
| La carte de la fente laissait croire que sa largeur était relevée | Elle dit que la largeur est réglée d'après une autre étude. Vérifié par un test |
| Au retour du neurone, une impulsion disparue était encore annoncée | L'annonce est oubliée avec elle. Vérifié par un test |
| Sur téléphone, voir le bouton en entier touchait la limite du zoom | Limite repoussée |
| La synapse changeait la portée de la caméra pour les autres échelles | Le moteur la règle échelle par échelle |

Le sixième point est laissé tel quel : le compteur de téléchargement garde les demandes échouées, pour ne jamais dépasser le volume autorisé. Le script qui choisit une synapse signale maintenant celles qu'il n'a pas pu examiner.

## Ce qui n'est pas prouvé

- **Le vrai Galaxy A16 dans la durée** : la synapse n'y a pas été mesurée téléphone froid, ni pendant dix minutes d'affilée.
- **Le pincement** pour plonger n'a pas été essayé avec de vrais doigts.
- Seul Chrome a été essayé.
- Une fois, le contrôle des types est resté bloqué pendant une construction, sur ce PC presque à court de mémoire. Cause non établie, non reproduite depuis.
