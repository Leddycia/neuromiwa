# pipeline/arteres

Relève les grandes artères montrées dans le cerveau : carotides, vertébrales, tronc basilaire, artères cérébrales antérieures, moyennes et postérieures.

Elles viennent de l'IRM d'une personne vivante, sans anévrisme, publiée sous licence CC0 1.0 par l'hôpital de Lausanne. Cette IRM fait ressortir le sang en mouvement. Crédit complet : [CREDITS.md](../../CREDITS.md). Les fichiers de départ restent dans `assets-raw/`, hors du dépôt.

- **Mesuré** : l'endroit où le sang circule, tous les 0,4 mm en largeur et 1 mm en hauteur.
- **Calculé** : l'axe et l'épaisseur de chaque artère, son nom, puis sa mise en place dans notre cerveau, qui est celui d'une autre personne. D'où l'étiquette « Reconstruit ».
- **Choisi pour l'image** : les couleurs, les passages clairs, et leur vitesse, très ralentie.

## Limites connues

- L'image fait 9 cm de haut : la fin des branches hautes manque.
- Seules les grosses artères se voient. Les branches fines n'apparaissent pas.
- Deux courts passages des artères antérieures sont complétés par calcul (`"complete": true` dans le fichier) : l'air des sinus y efface le signal.
- Une seule personne. Chez elle, l'artère postérieure droite semble partir surtout de la carotide. Cette variante est connue (S145 dans la [bibliothèque](../../docs/07-bibliotheque.md)).
- L'image d'ensemble de la tête, qui sert à la mise en place, a des coupes épaisses. Deux méthodes de calage donnent le même résultat à 1,4 mm près.

| Fichier | Rôle |
|---|---|
| `vaisseaux.py` | Trouve les tubes clairs, leur axe et leur épaisseur |
| `arbre.py` | Nomme les branches, les relie, les met dans le sens du sang |
| `situer.py` | Pose l'image des artères sur l'image de la tête |
| `arteres.py` | Le calcul complet, les contrôles et le fichier livré |

La mise en place dans notre cerveau utilise `superposer`, dans [`pipeline/faisceaux/caler.py`](../faisceaux/README.md).

## Refaire les artères

Depuis la racine du projet, avec les deux fichiers de `sub-001` dans `assets-raw\lausanne` (32,7 Mo, [OpenNeuro ds003949](https://openneuro.org/datasets/ds003949)), le modèle SynthSeg et les découpes de notre cerveau, faites par `pipeline/cerveau`. Environ une minute et demie, plus deux minutes la première fois :

```powershell
.venv\Scripts\python pipeline\arteres\arteres.py assets-raw\lausanne assets-raw\synthseg-1.0\synthseg_1.0.h5 assets-raw\edlow-2019\derive\pieces.npz assets-raw\edlow-2019\derive\cartes.npz essais\l3-cerveau-complet\modeles\arteres.json
```

Le programme affiche ses contrôles : superposition des structures, longueur et épaisseur de chaque artère, distance à la surface du cerveau. Il s'arrête si une artère attendue manque.

Mettez ensuite le poids et l'empreinte du fichier à jour dans `assets/manifest.json`, construisez le site, refaites les images de la version sans 3D (`node pipeline\legere\images.mjs cerveau`), puis construisez-le une dernière fois.

Tests : `python -m unittest`, depuis ce dossier.
