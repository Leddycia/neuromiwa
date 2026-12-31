# calculs/apprentissage

L'IA de la page [Entraîner une IA](https://neuromiwa.svarl.dev/fr/entrainer-ia/), calculée en Python : un seul neurone artificiel apprend à dire si une mangue est mûre, d'après sa couleur et sa souplesse.

Aucune donnée mesurée n'est utilisée : les mangues et la règle sont inventées. Une mangue est mûre quand sa couleur, plus deux fois sa souplesse, dépasse 1,5.

## Le calcul

1. Le neurone multiplie la couleur et la souplesse par leurs poids, ajoute le biais, puis change la somme en une part entre 0 et 1 (fonction sigmoïde).
2. L'erreur est l'entropie croisée moyenne sur tous les exemples.
3. Chaque correction change les trois nombres dans le sens qui réduit l'erreur (descente de gradient, avec un pas de 2). Il y en a 200.

La méthode est celle de *Dive into Deep Learning* (S85 dans la [bibliothèque](../../docs/07-bibliotheque.md)).

## Deux programmes, un même résultat

| | Site | Ici |
|---|---|---|
| Langage | TypeScript, [`apprentissage.ts`](../../packages/sim/src/apprentissage.ts) | Python, `apprentissage.py` |
| Calcul | Un exemple après l'autre | Tous les exemples d'un coup, avec NumPy |

`reference.json` contient les réponses du programme en Python pour les trois jeux d'exemples, à neuf corrections. L'essai [`mangues.test.ts`](../../packages/scenes/src/apprentissage/mangues.test.ts) demande au calcul du site les mêmes poids et la même erreur, à neuf décimales, et le même nombre de réponses justes.

Deux autres contrôles sont faits en Python seulement : la pente de l'erreur est comparée à des différences finies, et l'erreur obtenue avec des exemples faux est comparée au minimum trouvé par SciPy.

## Ce que l'on observe

| Exemples | Réponses justes sur ces exemples | Réponses justes sur 100 nouvelles mangues |
|---|---|---|
| Avant l'entraînement | 4 sur 12 | 25 |
| Douze exemples justes | 12 sur 12 | 98 |
| Deux exemples | 2 sur 2 | 62 |
| Douze exemples, dont quatre faux | 9 sur 12 | 59 |

## Limites

- Un seul neurone sépare les deux groupes par une ligne droite. Une grande IA en réunit beaucoup, en couches.
- D'habitude, les poids de départ sont tirés au hasard. Ici, ils sont fixes, pour que chaque essai se répète.
- Les résultats dépendent des exemples choisis : ce ne sont pas des chiffres généraux sur les IA.

## Lancer le calcul

Depuis la racine du projet, avec Python et les paquets de [`calculs/requirements.txt`](../requirements.txt) :

```powershell
.venv\Scripts\python calculs\apprentissage\apprentissage.py
```

```powershell
.venv\Scripts\python -m pytest calculs\apprentissage
```

Après un changement des exemples ou du calcul, `apprentissage.py --reference` refait `reference.json`.
