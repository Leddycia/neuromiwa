# Lot 12 : femmes et hommes, le graphique à curseur

**29/12/2026. Réussi sur ordinateur, puis sur le vrai Galaxy A16 avec des gestes tactiles envoyés par Chrome** : le curseur suit, 58 images par seconde ([mesures](../../tests/telephone/RESULTAT.md)).

![La carte en français sur grand écran, en anglais avec la deuxième étude, et en français au format téléphone](preuves/lot12-graphique.jpg)

## Ce qui existe

Dans la carte « Cerveaux de femmes et d'hommes » (`/fr/cerveau/femmes-et-hommes/`), en trois langues :

- **Deux courbes qui se recouvrent**, le volume du cerveau des femmes et celui des hommes, avec une couleur et un trait pour chacune. Ni rose ni bleu.
- **Un curseur** : le visiteur choisit un volume, et une phrase dit la part de chaque groupe dont le cerveau est moins volumineux. Exemple, de 19 à 26 ans : 1 200 cm³, 78 % des femmes et 23 % des hommes.
- **Le choix entre deux études**, jamais montrées ensemble : 19 à 26 ans (Pays-Bas), 21 à 89 ans (États-Unis).
- **« D'où viennent ces courbes ? »** : les sources, le sexe déclaré, les limites.

Le curseur s'utilise au doigt et au clavier, et un lecteur d'écran entend la phrase entière. Sans script, le graphique reste lisible à 1 200 cm³.

## Ce qui est mesuré, calculé

Le détail, les chiffres, la règle de vie privée et les limites sont dans [pipeline/groupes](../../pipeline/groupes/README.md). Le site ne reçoit aucune ligne par personne.

## Contrôles

| Contrôle | Résultat |
|---|---|
| Types et construction | Réussis |
| Essais unitaires | 860 sur 860, 96,95 % des instructions |
| Essais du calcul (Python) | 11 sur 11 |
| Navigateur, grand écran | 214 réussis, 23 sautés, 0 échec |
| Navigateur, format téléphone | 233 réussis, 4 sautés, 0 échec |
| Flashs | 24 sur 24 sur grand écran ; 5 réussis et 19 sautés au format téléphone |
| Fluidité, mesurée seule, PC branché | 8 sur 8, image la plus longue 43 ms (limite 60) |

## Défauts trouvés et corrigés

- Les repères étaient placés par des styles écrits dans la page, que la protection du site refuse : ils se superposaient à gauche sans script. Ils sont maintenant placés par des attributs du dessin.
- La courbe des femmes de la deuxième étude était coupée à gauche : l'axe commence à 700 cm³ au lieu de 750.

## Reste à faire

- Essayer le curseur avec un vrai doigt : les gestes de la mesure étaient envoyés par Chrome.
