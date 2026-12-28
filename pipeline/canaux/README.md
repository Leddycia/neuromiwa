# pipeline/canaux

Fabrique les trois protéines que l'on visite au dernier niveau : un canal à sodium, un canal à potassium et un récepteur NMDA, dans la membrane d'un neurone.

Leur forme vient de la Protein Data Bank, où les positions des atomes sont publiées sous licence CC0 1.0. Crédit complet : [CREDITS.md](../../CREDITS.md). Les fichiers de départ restent dans `assets-raw/`, hors du dépôt.

| Structure | Protéine | Retirée |
|---|---|---|
| [6J8E](https://www.rcsb.org/structure/6J8E) | Canal à sodium humain Nav1.2 | La toxine ajoutée pour l'étude |
| [9O10](https://www.rcsb.org/structure/9O10) | Canal à potassium humain Kv2.1 | Rien |
| [7EOS](https://www.rcsb.org/structure/7EOS) | Récepteur NMDA humain, GluN1 et GluN2A | Rien |

Ce qui est relevé : la place des atomes, celle du filtre à potassium et celle où se fixe le glutamate. Ce qui est calculé : la surface lisse des protéines et leur hauteur dans la membrane. Ce qui est dessiné par nous, et étiqueté sur le site : les lipides, le trajet des ions, l'ouverture des canaux. Les trois protéines sont réunies pour l'image ; dans un cerveau, elles ne sont pas côte à côte.

| Fichier | Rôle |
|---|---|
| `atomes.py` | Lit une structure et la pose debout dans la membrane, passage à la verticale |
| `canaux.py` | Surface des trois protéines, atomes du filtre, places du glutamate |
| `canaux_3d.py` | Le modèle 3D complet, avec Blender |
| `affiches.mjs` | Les quatre images fixes montrées avant la 3D ; met le manifeste à jour |
| `../optimize/neurone.mjs` | Compresse, valide et mesure le fichier livré |

## Refaire les canaux

Depuis la racine du projet, avec les trois fichiers `.cif.gz` de `https://files.rcsb.org/download/` dans `assets-raw\molecules` (1,3 Mo en tout) :

```powershell
.venv\Scripts\python pipeline\canaux\canaux.py assets-raw\molecules assets-raw\molecules\formes.npz packages\scenes\src\canaux\filtre.json
```

Deux niveaux : `leger` pour le téléphone, `fin` pour l'ordinateur.

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup --python-exit-code 3 --python pipeline\canaux\canaux_3d.py -- assets-raw\molecules\formes.npz assets-raw\molecules\brut leger
```

Compressez ensuite le fichier rendu avec `pipeline/optimize/neurone.mjs`, qui attend la source, la sortie, le nombre de triangles et le poids à ne pas dépasser. Mettez son poids et son empreinte à jour dans `assets/manifest.json` : la construction du site refuse un fichier dont l'empreinte a changé.

Construisez le site, refaites les images fixes et celles de la version sans 3D, puis construisez-le une dernière fois :

```powershell
node pipeline\canaux\affiches.mjs
```

```powershell
node pipeline\legere\images.mjs canaux
```

Tests : `python -m unittest test_canaux`, depuis ce dossier.
