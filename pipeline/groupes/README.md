# pipeline/groupes

Calcule les courbes de la carte « Cerveaux de femmes et d'hommes » : le volume du cerveau de deux groupes, dans deux études publiques, sous licence CC0 1.0. Crédit complet : [CREDITS.md](../../CREDITS.md).

- **Mesuré** : le volume du cerveau de chaque personne, sans les ventricules (`BrainSegVolNotVent`), tel que les études le publient.
- **Déclaré** : le sexe, indiqué par la personne, avec deux réponses possibles.
- **Calculé** : les courbes lissées, les pourcentages, l'écart moyen et le recouvrement.

| | Pays-Bas (AOMIC ID1000) | États-Unis (Dallas, premier examen) |
|---|---|---|
| Âges | 19 à 26 ans | 21 à 89 ans |
| Femmes | 482, moyenne 1 132 cm³, une mesure écartée | 287, moyenne 1 026 cm³ |
| Hommes | 445, moyenne 1 273 cm³ | 177, moyenne 1 141 cm³ |
| Écart des moyennes | 12,5 % | 11,2 % |
| Recouvrement | 44 % | 60 % |

Repère : Ritchie et al., 2018 (S33 dans la [bibliothèque](../../docs/07-bibliotheque.md)), 10,6 % d'écart et 48,1 % de recouvrement, chez 5 216 adultes de 44 à 77 ans.

## Vie privée

Les fichiers de départ contiennent bien plus que le sexe et l'âge. `lire.py` ne garde que le sexe, l'âge et le volume. Le fichier livré ne contient que des groupes : cinq personnes au moins derrière chaque extrémité, des pourcentages arrondis, aucune ligne par personne.

## Limites connues

- Les deux études n'ont ni le même appareil ni les mêmes âges : leurs volumes ne se comparent pas. Le site montre l'une ou l'autre, jamais les deux ensemble, et le dit.
- Une mesure est écartée quand elle dépasse les quartiles de plus de trois fois leur écart. La règle est la même pour les quatre groupes. Une seule mesure est concernée : 1 571 cm³, chez une femme de l'étude néerlandaise. Avec elle, l'écart moyen est de 12,4 % au lieu de 12,5 %.
- Le lissage déplace les pourcentages de 2 à 3 points au plus, et de 4 points dans le plus petit groupe (177 hommes).
- Dans l'étude de Dallas, le volume baisse avec l'âge (corrélation de -0,55 chez les femmes, -0,53 chez les hommes) : chaque courbe mêle des adultes de tous âges. L'âge moyen des deux groupes est proche, 58,1 et 58,7 ans.
- La petite bosse à droite de la courbe des jeunes femmes vient de cinq personnes seulement. Réunir leurs volumes, pour ne désigner personne, l'accentue un peu.

| Fichier | Rôle |
|---|---|
| `lire.py` | Lit les deux études, dont un classeur Excel, sans rien installer |
| `groupes.py` | Le calcul, puis le fichier livré |

## Refaire les courbes

Avec les quatre fichiers dans `assets-raw\aomic-id1000` ([OpenNeuro ds003097](https://openneuro.org/datasets/ds003097), 0,62 Mo) et `assets-raw\dallas` ([OpenNeuro ds004856](https://openneuro.org/datasets/ds004856), 2,72 Mo), depuis la racine du projet :

```powershell
.venv\Scripts\python.exe pipeline\groupes\groupes.py assets-raw\aomic-id1000 assets-raw\dallas packages\content\eclairages\groupes.json
```

Les essais :

```powershell
.venv\Scripts\python.exe pipeline\groupes\test_groupes.py
```
