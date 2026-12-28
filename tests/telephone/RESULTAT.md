# Le Galaxy A16 : réussi du lot 2 au lot 7, à confirmer pour la synapse

Mesuré le 23/12/2026 sur le vrai téléphone : SM-A165M, Android 16, Chrome 159, 4 Go de mémoire annoncés, branché en USB.

**Critère : 30 images par seconde pendant 10 minutes, capteurs relevés.** Obtenu : 59 en moyenne, du début à la fin.

![Le site sur l'A16, dehors puis dans le tissu](resultats/preuve.jpg)

Les captures de cette page ont été refaites le 27/12/2026 : elles montrent le site de ce jour.

## Jusqu'à la synapse (lot 8)

Mesuré le 27/12/2026, même téléphone, passé entre-temps à Android 17, réglage automatique : WebGL 2, finesse 1,25, 185 113 triangles. **Critère : 30 images par seconde partout.** Obtenu : 41,7 au plus bas, batterie à 37,9 °C. **Très chaud, le téléphone passe sous ce critère** (voir plus bas).

![La synapse, l'impulsion et le miroir, photographiés sur l'A16](resultats/preuve-synapse.jpg)

| Moment | Images par seconde | Pire image | Temps sous 30 images par seconde |
|---|---|---|---|
| Plongée depuis le neurone | 45,4 | 50 ms | 9 % |
| Face à la synapse | 42,7 | 50 ms | 3,1 % |
| Impulsion, 3 premières secondes | 41,7 | 50 ms | 1,7 % |
| Impulsion, 8 secondes suivantes | 42,3 | 50 ms | 3,7 % |
| Miroir ouvert | 55,1 | 33 ms | 0 % |
| Remontée au neurone | 56,4 | 33 ms | 0 % |

Temps d'ouverture, sans rien en mémoire, deux essais chacun. La 4G est imitée par Chrome : 9 Mbit/s et 85 ms d'attente.

| Page ouverte directement | Reçu | Texte visible | 3D prête, par câble | 3D prête, en 4G imitée |
|---|---|---|---|---|
| Synapse | 1,19 Mo | 0,2 à 0,3 s | 0,9 à 1 s | 2,6 à 2,7 s |
| Neurone | 1,88 Mo | 0,2 à 0,3 s | 0,9 à 1,2 s | 3,2 à 3,6 s |

### Quand le téléphone est très chaud

Après plusieurs minutes de mesures, la surface était à 45 °C environ et Android bridait le téléphone (état « sévère »). Six secondes face à la synapse, trois fois par version, en alternance :

| | Ce lot | Version complète, avec les images sans 3D et la carte « femmes et hommes » |
|---|---|---|
| Batterie de 38,3 à 38,5 °C, finesse 1,25 | 29,7 à 30,7 | 25,8 à 29,9 |
| Batterie à 39,7 °C, finesse baissée à 1 par le site | 20,9 à 21,1 | 20,8 à 21 |

Les deux versions se tiennent de près. Une partie de la chaleur venait de l'outil : entre deux mesures, Chrome restait devant, sur un ancien onglet du site qui continuait de s'animer. L'outil revient maintenant à l'écran d'accueil.

### La version complète, le même jour

Un seul passage, téléphone chaud : surface à 42 °C au départ, batterie à 38,9 °C, bridage « modéré ». Obtenu : 42 images par seconde au plus bas, comme ce lot seul.

| Moment | Images par seconde | Pire image | Temps sous 30 images par seconde |
|---|---|---|---|
| Plongée depuis le neurone | 46,8 | 50 ms | 4 % |
| Face à la synapse | 43 | 50 ms | 7,5 % |
| Impulsion, 3 premières secondes | 42 | 50 ms | 6,7 % |
| Impulsion, 10 secondes suivantes | 42,5 | 50 ms | 7 % |
| Miroir ouvert | 54 | 34 ms | 0 % |
| Remontée au neurone | 54 | 50 ms | 5 % |

Sans 3D, « Envoyer une impulsion » tient 59,8 images par seconde, même avec un bridage « sévère ». L'explication ne couvre ni la fente ni les boutons.

### La visite complète, refaite le même jour

Batterie à 38 °C, contre 35,8 °C le 23/12/2026. En moyenne, tout reste au-dessus de 30 images par seconde, sauf la préparation : 0,8 seconde, tête immobile.

| Moment | 23/12/2026 | 27/12/2026 |
|---|---|---|
| Arachnoïde et liquide | 46,6 | 43,5 |
| Arrivée au cortex | 47,6 | 41,4 |
| Cerveau avec les ondes | 59 | 52,9 |
| Plongée vers le neurone | 58,4 | 54,4 |
| Remontée au cerveau | 57,2 | 44,8 |

La baisse peut venir de la chaleur, d'Android 17 ou des changements du site : rien ne permet encore de trancher.

## De la peau au neurone (lots 5, 6 et 7)

Mesuré le 23/12/2026 au soir, même téléphone, réglage automatique : WebGL 2, finesse 1,25, 149 100 triangles pour le cerveau et 173 187 pour le neurone. **Critère : 30 images par seconde partout.** Obtenu : 46,6 au plus bas.

![Le cerveau, le miroir, le tissu, le neurone et son miroir, photographiés sur l'A16](resultats/preuve-neurone.jpg)

| Moment | Images par seconde | Pire image | Temps sous 30 images par seconde |
|---|---|---|---|
| Tête | 60 | 17 ms | 0 % |
| Cuir chevelu | 59,7 | 33 ms | 0 % |
| Os du crâne | 59,2 | 33 ms | 0 % |
| Dure-mère | 57 | 33 ms | 0 % |
| Arachnoïde et liquide | 46,6 | 50 ms | 2,5 % |
| Arrivée au cortex | 47,6 | 50 ms | 2,5 % |
| Cerveau avec les ondes | 59 | 50 ms | 0,5 % |
| Miroir ouvert, cerveau | 59,6 | 33 ms | 0 % |
| Plongée vers le neurone | 58,4 | 83 ms, une fois | 1,7 % |
| Impulsion du neurone | 60 | 17 ms | 0 % |
| Miroir ouvert, neurone | 60 | 17 ms | 0 % |
| Remontée au cerveau | 57,2 | 33 ms | 0 % |

Batterie à 35,8 °C.

### Deux défauts trouvés grâce au téléphone, corrigés

| Défaut | Avant | Après |
|---|---|---|
| Première visite : la tête attendait, saccadée, pendant que le cerveau se préparait | 3,7 s à 8 images par seconde | 1 s environ, tête immobile |
| Premier choix d'une structure : l'image se bloquait | 200 ms | 17 ms |

La cause était la même : chaque matière différente demande un programme à la carte graphique, et l'A16 les fabrique un par un. Les 23 structures en avaient chacune une. Elles en partagent maintenant deux, et la scène est passée de 28 programmes à 10, sans changement visible à l'image. Un essai refuse désormais plus de 12 programmes, et tout programme fabriqué après coup.

## Dix minutes d'affilée

Réglage automatique du site : modèle léger (149 100 triangles), WebGL 2, finesse 1,25, inclinaison active. La caméra change de place toutes les 30 secondes, dehors puis dans le tissu.

| | Résultat |
|---|---|
| Images par seconde, moyenne la plus basse sur 30 s | 57,3 |
| Images par seconde, moyenne la plus haute sur 30 s | 60 |
| Temps passé sous 30 images par seconde, au pire | 0,7 % |
| Batterie au début, au plus chaud, à la fin | 36,2 °C, 37 °C, 36,7 °C |
| Baisse automatique de la finesse | Aucune |

## Ce qui coûte : les pixels, pas les triangles

Mesures de 5 secondes, en images par seconde moyennes.

| Modèle et finesse | Dehors | Entrée | Dans le tissu |
|---|---|---|---|
| 150 000 triangles, WebGL 2, finesse 1,5 | 47,9 | 40,4 | 46,9 |
| 300 000 triangles, WebGL 2, finesse 1,5 | 44,1 | 39,8 | 46,8 |
| 150 000 triangles, WebGPU, finesse 1,5 | 45,8 | 36,6 | 49,2 |
| 300 000 triangles, WebGPU, finesse 1,5 | l'onglet plante | | |
| 150 000 triangles, WebGL 2, finesse 1 | 57 | 58,7 | 60 |
| 300 000 triangles, WebGL 2, finesse 1 | 60 | 59,1 | 60 |

## Capteurs

- Pas de gyroscope : la vitesse de rotation reste vide. Il y a un accéléromètre et une boussole.
- L'orientation arrive quand même, 53 à 59 fois par seconde. Téléphone posé, elle tremble de 0,25° environ.
- L'inclinaison du site ignore tout ce qui est sous 1°, donc ce tremblement ne se voit pas.

## Décisions

1. **Finesse maximale sur téléphone : 1,25** au lieu de 1,5. La différence de netteté se voit à peine, la cadence passe d'environ 47 à 59.
2. **Modèle léger par défaut sur téléphone.** L'A16 supporte le modèle fin, mais celui-ci pèse 3,07 Mo au lieu de 1,69. Le visiteur peut le choisir dans les réglages.
3. **WebGL 2 sur téléphone.** WebGPU n'est pas plus rapide ici et il a fait planter l'onglet avec le modèle fin.
4. **L'inclinaison est gardée**, coupée au départ. Effet jugé bon par Leddycia, téléphone en main, le 23/12/2026. Le bouton « Activer le mouvement » l'allume, puis disparaît ; le réglage « Mouvement : réduit » la coupe (changé le 23/12/2026). La caméra tourne de 17° au plus dehors, de 7° au plus dans le tissu, et ne penche jamais sur le côté.

## Corrigé en route

La règle d'échelle passait sur le bouton « Structures » dès que le bouton du mouvement prenait une rangée. Un test le contrôle maintenant.

## Pas encore prouvé

- La synapse, téléphone froid, et pendant dix minutes d'affilée.
- La version complète : sa visite entière et son temps d'ouverture, et la synapse téléphone froid. Le débogage USB s'est coupé 30 minutes après son activation, avant la fin des mesures.
- Pendant la seconde de préparation de la première visite, il reste deux images longues, de 0,3 à 0,5 s. La tête est immobile à ce moment-là.
- Les dix minutes d'affilée datent d'avant l'entrée et le neurone. Le parcours complet a été mesuré sur deux minutes.
- Sans gyroscope, tourner sur soi avec le téléphone bien droit ne bouge pas le cerveau. Seul le fait de le pencher compte.
- Le modèle fin n'a été mesuré que quelques secondes, pas 10 minutes.
- Le téléphone était branché et immobile. Rien n'est mesuré sur batterie, en 4G, ni sur iPhone.
- Les captures et le fichier détaillé du tableau « Ce qui coûte » ont été effacés par erreur : Playwright vide `tests/resultats`. Les chiffres sont dans `resultats/matrice.txt`, et l'outil écrit maintenant dans son propre dossier.

## Refaire les mesures

Site construit et servi (`pnpm build`, `pnpm servir`), téléphone branché, débogage USB autorisé, écran déverrouillé.

- `node tests/telephone/mesurer.mjs entree` : 2 minutes environ. L'entrée couche par couche, les ondes, le miroir ouvert, puis la plongée jusqu'au neurone et le retour : à refaire à chaque nouvelle échelle.
- `node tests/telephone/mesurer.mjs neurone` : 1 minute environ. La seconde moitié seulement, du tissu au neurone.
- `node tests/telephone/mesurer.mjs synapse` : 1 minute environ. Du neurone à la synapse, l'impulsion, le miroir, puis le retour.
- `node tests/telephone/mesurer.mjs ouverture` : 1 minute environ. Le temps d'ouverture des pages de la synapse et du neurone, par câble puis en 4G imitée.
- `node tests/telephone/mesurer.mjs capteurs` : 15 secondes environ.
- `node tests/telephone/mesurer.mjs matrice` : 3 minutes environ.
- `node tests/telephone/mesurer.mjs duree 600` : 10 minutes.

Partir d'un téléphone froid : une batterie à plus de 38 °C fausse les chiffres.

L'outil ouvre son propre onglet dans Chrome, le referme, puis revient à l'écran d'accueil. Il ne touche pas aux autres onglets.
