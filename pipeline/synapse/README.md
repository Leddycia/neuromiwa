# pipeline/synapse

Fabrique la synapse que l'on visite : une vraie synapse humaine, relevée au microscope électronique dans le cortex temporal d'une personne opérée de l'épilepsie.

Le relevé vient de H01, le fragment de cortex publié par Google et Harvard sous licence CC BY 4.0 (Shapson-Coe et al., 2024). Crédit complet : [CREDITS.md](../../CREDITS.md). Les fichiers de départ restent dans `assets-raw/`, hors du dépôt.

Ce qui est relevé : la forme du bouton, celle de l'épine, la place du contact et les cellules voisines. Ce qui est dessiné par nous, et étiqueté sur le site : les vésicules, les récepteurs, les molécules. La largeur de la fente est réglée : le découpage de H01 laisse environ 38 nm entre les deux contours, ramenés à 16 nm d'après Yakoubi et al., 2019 (S29).

| Fichier | Rôle |
|---|---|
| `h01.py` | Lit de petits morceaux de H01, les garde sur le disque et s'arrête à 60 Mo |
| `choisir.py` | Examine des synapses tirées au hasard et les note |
| `extraire.py` | Garde celle qui a été retenue, avec une image du microscope pour contrôler |
| `champ.py` | Surfaces lisses, largeur de la fente, trajets du signal, place des petites pièces |
| `synapse_3d.py` | Le modèle 3D complet, avec Blender |
| `affiches.mjs` | Les quatre images fixes montrées avant la 3D ; met le manifeste à jour |
| `../optimize/neurone.mjs` | Compresse, valide et mesure le fichier livré |

Chaque sommet porte le chemin parcouru depuis le bout de l'axone (bouton) ou depuis le contact (épine). Le site s'en sert pour faire avancer le signal dans la vraie forme.

## Refaire la synapse

Depuis la racine du projet. L'extraction télécharge environ 20 Mo ; relancée, elle reprend avec ce qui est déjà sur le disque.

```powershell
.venv\Scripts\python pipeline\synapse\extraire.py assets-raw\h01 assets-raw\synapse\extrait.npz assets-raw\synapse\controle.png
```

```powershell
.venv\Scripts\python pipeline\synapse\champ.py assets-raw\synapse\extrait.npz assets-raw\synapse\champ.npz packages\scenes\src\synapse\lieux.json
```

Deux niveaux : `leger` pour le téléphone, `fin` pour l'ordinateur.

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup --python-exit-code 3 --python pipeline\synapse\synapse_3d.py -- assets-raw\synapse\champ.npz assets-raw\synapse\brut leger
```

Compressez ensuite le fichier rendu avec `pipeline/optimize/neurone.mjs`, qui attend la source, la sortie, le nombre de triangles et le poids à ne pas dépasser. Mettez son poids et son empreinte à jour dans `assets/manifest.json` : la construction du site refuse un fichier dont l'empreinte a changé.

Construisez le site, refaites les images fixes, puis construisez-le une dernière fois :

```powershell
node pipeline\synapse\affiches.mjs
```

Tests : `python -m unittest test_synapse`, depuis ce dossier.
