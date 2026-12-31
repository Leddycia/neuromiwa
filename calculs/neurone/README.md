# calculs/neurone

Le neurone de la page [Régler un neurone](https://neuromiwa.vercel.app/fr/neurone-reglable/), calculé en Python : un courant, sa durée, la part des canaux sodium et potassium qui fonctionnent, et la tension de la membrane qui répond.

Les équations sont celles de Hodgkin et Huxley, publiées en 1952 (S108 dans la [bibliothèque](../../docs/07-bibliotheque.md)). Aucune donnée mesurée n'est utilisée : tout est calculé.

## Deux calculs, un même résultat

| | Site | Ici |
|---|---|---|
| Langage | TypeScript, [`experience.ts`](../../packages/sim/src/experience.ts) | Python, `neurone.py` |
| Méthode | Un pas fixe de 0,01 ms, avec la solution exacte des portes sur chaque pas | `solve_ivp` de SciPy (LSODA), qui choisit la taille de ses pas |

`reference.json` contient la réponse du programme en Python pour 14 réglages. L'essai [`experience.test.ts`](../../packages/sim/src/experience.test.ts) demande au calcul du site :

- le même nombre d'impulsions ;
- le même instant pour chacune, à moins de 0,1 ms près ;
- la même tension en dehors des impulsions, à moins de 0,5 mV près.

## Ce que l'on observe

| Réglage | Résultat |
|---|---|
| 2 µA/cm² pendant 50 ms | Aucune impulsion |
| 10 µA/cm² pendant 2 ms | Une impulsion |
| 10 µA/cm² pendant 50 ms | Quatre impulsions, une toutes les 15 ms environ |
| 10 µA/cm² pendant 50 ms, 10 % des canaux sodium | Aucune impulsion |
| Sans courant, 50 % des canaux potassium | Des impulsions partent seules |

## Limites

- Les équations viennent de l'axone géant du calmar, à 6,3 °C. Un neurone humain a d'autres sortes de canaux, et il est plus chaud.
- Le neurone est réduit à un point : ni dendrites, ni synapses, ni trajet le long de l'axone.
- Les canaux retirés le sont tous au début de la mesure. Le calcul ne représente ni une maladie ni un médicament.

## Lancer le calcul

Depuis la racine du projet, avec Python, NumPy et SciPy, et pytest pour les contrôles :

```powershell
.venv\Scripts\python calculs\neurone\neurone.py --courant 10 --duree 50 --sodium 100 --potassium 100
```

```powershell
.venv\Scripts\python -m pytest calculs\neurone
```

Après un changement des équations ou des réglages comparés, `neurone.py --reference` refait `reference.json`.
