# pipeline/cortex

Prépare la vue du cortex : un vrai fragment de cortex humain, de la surface à la substance blanche.

Le fragment vient du relevé H01 (Harvard et Google, CC BY 4.0). C'est un morceau de cortex temporal, retiré pendant une opération de l'épilepsie, puis photographié au microscope électronique. Il mesure 3,5 mm de haut, 2,1 mm de large et 0,17 mm d'épaisseur. Crédit complet : [CREDITS.md](../../CREDITS.md).

- **Relevé** : la place et la taille de 49 173 cellules, les limites des couches, le tracé et l'épaisseur des branches de 104 neurones corrigés à la main par l'équipe de H01.
- **Calculé** : la surface des branches, adoucie, et la distance de chaque point au corps cellulaire. D'où l'étiquette « Reconstruit ».
- **Choisi pour l'image** : les couleurs, le signal, son ordre et sa vitesse. L'ordre des couches (4, 3, 2, 1, 5, 6) suit le schéma classique, établi surtout chez le chat (S21 dans la [bibliothèque](../../docs/07-bibliotheque.md)).

## Limites connues

- Une seule personne, un seul endroit du cortex.
- 104 neurones ont leurs branches ; les autres cellules sont montrées par leur seul corps cellulaire, dessiné rond.
- Les cellules ne sont pas triées par type : neurones et cellules gliales ont la même forme à l'écran.
- Là où le tracé s'interrompt sur plus de 3 µm, le vide est laissé.
- Le téléphone montre une cellule sur trois, tirée au hasard.
- À l'écran, les branches fines sont épaissies pour rester visibles.

| Fichier | Rôle |
|---|---|
| `couches.mjs` | Lit la forme des couches |
| `lire.py` | Lit les cellules, les couches et les neurones, et les met dans le repère du site |
| `arbres.py` | Réunit les morceaux d'un neurone et garde ses branches utiles |
| `cortex.py` | Le calcul complet : fichiers de cellules et mesures |
| `cortex_3d.py` | Modèle les 104 neurones dans Blender |
| `affiches.mjs` | Images fixes de la vue, prises depuis le site construit |

## Refaire le cortex

Depuis la racine du projet, avec les trois fichiers H01 (61,7 Mo) et leurs quatre fiches techniques dans `assets-raw\h01-cortex` :

```powershell
node pipeline/cortex/couches.mjs
.venv\Scripts\python.exe pipeline\cortex\cortex.py
$blender = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
$derive = "assets-raw\h01-cortex\derive"
& $blender -b --factory-startup --python-exit-code 3 --python pipeline\cortex\cortex_3d.py -- $derive\neurones.npz $derive leger
& $blender -b --factory-startup --python-exit-code 3 --python pipeline\cortex\cortex_3d.py -- $derive\neurones.npz $derive fin
node pipeline/optimize/neurone.mjs $derive\cortex-leger-brut.glb assets\cortex\cortex-leger.glb 150000 1300000
node pipeline/optimize/neurone.mjs $derive\cortex-fin-brut.glb assets\cortex\cortex-fin.glb 450000 3200000
```

Le calcul dure 17 secondes, chaque modèle environ 45 secondes. Copier ensuite `cellules-leger.json` et `cellules-fin.json` dans `assets\cortex`, puis mettre à jour les empreintes dans `assets\manifest.json`.

## Contrôles

```powershell
.venv\Scripts\python.exe pipeline\cortex\test_cortex.py
```
