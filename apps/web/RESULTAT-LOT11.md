# Lot 11 : les faisceaux de fibres, les grandes artères et les couches du cortex

**28/12/2026. Réussi sur ordinateur, puis sur le vrai Galaxy A16 le 29/12/2026** : 59 à 60 images par seconde sur les faisceaux, les artères et le cortex ([mesures](../../tests/telephone/RESULTAT.md)).
![Quatre faisceaux dans le cerveau transparent : corps calleux, voie motrice droite, faisceau arqué gauche et cingulum droit](preuves/lot11-faisceaux.jpg)

![Les grandes artères dans le cerveau transparent : l'ensemble vu de face, l'artère cérébrale moyenne gauche, les antérieures et la postérieure droite](preuves/lot11-arteres.jpg)

![Un fragment de cortex humain : l'ensemble à deux moments du signal, puis les couches 3 et 5 choisies](preuves/lot11-cortex.jpg)

## Ce qui existe

### Les faisceaux et les artères, dans la vue du cerveau

La liste des structures du cerveau compte treize entrées de plus. Sept faisceaux :

- **Le corps calleux**, principal faisceau entre les deux hémisphères ;
- **Les voies motrices**, gauche et droite, du cortex vers la moelle épinière ;
- **Les faisceaux arqués**, gauche et droit, liés au langage ;
- **Les cingulums**, gauche et droit, au-dessus du corps calleux.

Et six entrées pour les artères :

- **Les grandes artères**, tout l'arbre, du cou jusqu'aux branches du cerveau ;
- **Les artères cérébrales antérieures**, ensemble : elles se suivent de trop près pour être séparées ;
- **Les artères cérébrales moyennes**, gauche et droite ;
- **Les artères cérébrales postérieures**, gauche et droite.

Choisi, un faisceau ou une artère apparaît dans le cerveau devenu transparent. Des ondes parcourent les fibres ; dans les artères, des passages clairs montrent le sens du sang. Une artère choisie se voit avec le reste de l'arbre, plus sombre, et toucher une branche ouvre sa fiche.

Chaque entrée a sa carte et ses sources, en trois langues. Trois faisceaux et l'ensemble des artères se comparent à l'IA, verdict « ressemblance partielle » ; la voie motrice et les artères du cerveau prises une à une n'ont pas d'équivalent. Sans 3D, chaque entrée a son image.

### Les couches du cortex, une vue de plus

Entre le cerveau et le neurone, la visite passe par un vrai fragment de cortex humain, de la surface à la substance blanche. La barre compte maintenant cinq vues.

- **49 173 cellules** à leur vraie place sur ordinateur ; une sur trois sur téléphone.
- **104 neurones** avec leurs branches, 532 mm en tout.
- **Sept parties** à choisir : les six couches et la substance blanche. Chacune a sa carte, son nombre de cellules, ses sources et son image sans 3D, en trois langues.
- **Un signal** part de la couche 4, gagne les couches 3, 2 et 1, puis 5 et 6. Une couche choisie se voit seule en pleine couleur, avec son propre signal.
- **La comparaison avec l'IA** : « couche du cortex » et « couche d'un réseau », verdict « ressemblance trompeuse ». Le mot est le même, le rôle ne l'est pas.

Le fragment est mince (0,17 mm) : il oscille devant le visiteur au lieu de faire un tour complet, et les boutons d'angle sont retirés de cette vue.

## Ce qui est mesuré, calculé, dessiné

**Les faisceaux**

- **Mesuré** : la direction dans laquelle l'eau se déplace le plus facilement, tous les 2 mm, dans le cerveau d'une personne vivante (collection AOMIC, CC0 1.0).
- **Calculé** : le trajet des fibres, puis leur mise en place dans notre cerveau, qui est celui d'une autre personne. Le site le dit sur chaque carte.
- **Choisi pour l'image** : le nombre de fibres (540), leur épaisseur, leurs couleurs et les ondes.

**Limites** : là où des faisceaux se croisent, le calcul en perd une partie. Il manque presque toutes les fibres motrices de la main et du visage, et la partie temporale du cingulum.

**Les artères**

- **Mesuré** : l'endroit où le sang circule, dans l'IRM d'une troisième personne, sans anévrisme (Lausanne, CC0 1.0).
- **Calculé** : l'axe et l'épaisseur de chaque artère, puis leur mise en place dans notre cerveau. Le site le dit sur chaque carte.
- **Choisi pour l'image** : les couleurs et la vitesse des passages clairs, très ralentie.

**Limites** : l'image s'arrête avant le haut du cerveau, donc la fin des branches hautes manque. Les artères fines ne s'y voient pas. Deux courts passages des artères antérieures sont complétés par calcul, et leur fiche le dit.

**Les couches du cortex**

- **Relevé** : la place et la taille des cellules, les limites des couches, le tracé et l'épaisseur des branches de 104 neurones, dans un fragment de cortex temporal photographié au microscope électronique (H01, CC BY 4.0).
- **Calculé** : la surface des branches, adoucie et épaissie pour rester visible.
- **Choisi pour l'image** : les couleurs, la forme ronde des cellules, le signal, son ordre et sa vitesse.

**Limites** : une seule personne, opérée de l'épilepsie, et un seul endroit du cortex. Seules 104 cellules ont leurs branches. Neurones et cellules gliales ne sont pas distingués. L'ordre du signal suit un schéma établi surtout chez le chat. Là où le tracé d'un neurone s'interrompt, le vide est laissé.

Les sources portent les numéros S134 à S155 dans la [bibliothèque](../../docs/07-bibliotheque.md). Fabrication : [pipeline/faisceaux](../../pipeline/faisceaux/README.md), [pipeline/arteres](../../pipeline/arteres/README.md) et [pipeline/cortex](../../pipeline/cortex/README.md).

## Contrôles

| Contrôle | Résultat |
|---|---|
| Faisceaux : superposition des deux cerveaux après le calage (1 = parfaite) | De 0,64 à 0,94 selon la structure |
| Faisceaux : part des fibres située dans le cerveau | 98,8 % au moins, selon le faisceau |
| Artères : superposition des deux cerveaux après le calage | De 0,71 à 0,95 selon la structure |
| Artères : mise en place vérifiée par deux méthodes | Même résultat à 1,4 mm près |
| Artères : distance hors de la surface du cerveau | 3 mm au plus pour les artères cérébrales |
| Essais unitaires | 849 sur 849 ; 97 % des instructions couvertes |
| Calculs en Python | Faisceaux 22 essais sur 22, artères 18 sur 18, cortex 10 sur 10 |
| Parcours dans Chrome, ordinateur et format téléphone | 440 réussis sur 441, 27 sautés. Le dernier visait un seul point d'un cerveau qui tourne : corrigé, puis réussi 10 fois sur 10 |
| Flashs | 29 essais réussis, 19 sautés ; limite de 3 par seconde respectée, faisceaux, artères et cortex compris |
| Poids de la page du cerveau | 3,39 Mo sur ordinateur, 1,90 Mo sur téléphone |
| Poids de la page du cortex | 4,37 Mo sur ordinateur, 2,21 Mo sur téléphone |
| Triangles du cerveau | 369 772 sur ordinateur, 211 020 sur téléphone |
| Triangles du cortex | 546 098 sur ordinateur, 215 280 sur téléphone |
| Programmes graphiques du cerveau | 11, limite 12 : les artères partagent celui des faisceaux |

**Plongées d'une échelle à l'autre** (limite 60 ms par image), mesurées seules, sur ordinateur et en format téléphone, carte graphique AMD 780M, PC sur batterie : 50 ms au plus, cortex compris. Une mesure précédente avait donné 200 ms vers les molécules, au tout premier essai, juste après qu'un autre programme avait occupé la carte graphique. Ce blocage n'est pas revenu en six essais sur ordinateur.

## Trouvé en contrôlant

| Défaut | Correction |
|---|---|
| Le programme graphique des faisceaux n'était fabriqué qu'au premier choix, ce qui bloque l'image un instant sur un téléphone | Il est préparé avec le reste du cerveau. Vérifié par un essai |
| De près, les fibres étaient anguleuses | Adoucies au calcul et à l'affichage |
| Neuf fibres de la voie motrice droite s'écartaient du faisceau dans le tronc cérébral | Retirées par une règle, vérifiée par un essai |
| Le faisceau arqué se confondait avec le contour du cerveau | Autre couleur, fibres plus claires |
| L'axe coupait la boucle de la carotide sous le cerveau | Le calcul reste dans la partie la plus claire de l'artère. Vérifié par un essai |
| Un repère manquant donnait un mauvais nom à une artère, sans avertir | Le calcul s'arrête si une artère attendue manque |
| Vues de côté, les artères se cachaient les unes les autres | Un angle de vue choisi pour l'ensemble, les antérieures et les postérieures |
| Le rouge des artères ressortait mal sur le fond | Couleur plus vive ; seules les artères choisies s'animent |
| Le signal du cortex, trop épais et trop blanc, cachait la couleur des couches | Signal plus fin et moins lumineux |
| Aller au cortex sans avoir attendu arrêtait l'image de 150 à 200 ms | Les pièces du réseau artificiel sont des copies de deux modèles, et la préparation est répartie sur plusieurs images : 33 ms. Les autres vues en profitent |
| L'accueil et la page « introuvable » ne menaient pas au cortex | Un bouton « Voir le cortex » |
| À cinq boutons, la barre des vues couvrait « Réglages » sur les petits téléphones couchés | Barre resserrée, titres moins larges |
| À cinq boutons, la barre dépassait aussi sur les téléphones étroits tenus debout : « Molécules » était coupé en français à 360 pixels de large | Mots un peu plus petits sous 380 pixels, même écart entre tous. Vérifié par un essai à 320, 360 et 384 pixels, dans les trois langues |

## Ce qui reste

- **Remesurer la première plongée vers le cortex sur l'A16 froid.** Elle saccadait une demi-seconde ; depuis le 29/12/2026, la version téléphone prépare le cortex dès qu'on regarde le cerveau (1,24 Mo de plus), et les deux premiers essais ne montrent plus d'à-coup pendant la plongée. Il reste une image de 67 à 117 ms à l'arrivée ([mesures](../../tests/telephone/RESULTAT.md)).
- Sur ordinateur, le cortex pèse 3,4 Mo : il attend toujours que le visiteur soit entré dans le cerveau, et la plongée est fluide.
