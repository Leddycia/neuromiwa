# pipeline/faisceaux

Calcule les grands faisceaux de fibres montrés dans le cerveau : corps calleux, voies motrices, faisceaux arqués et cingulums.

La direction des fibres vient de l'IRM de diffusion d'une personne vivante, publiée sous licence CC0 1.0 dans la collection AOMIC. Crédit complet : [CREDITS.md](../../CREDITS.md). Les fichiers de départ restent dans `assets-raw/`, hors du dépôt.

- **Mesuré** : la direction dans laquelle l'eau se déplace le plus facilement, tous les 2 mm. Elle suit les fibres.
- **Calculé** : le trajet des fibres, suivi de proche en proche, le choix des fibres de chaque faisceau, puis leur mise en place dans notre cerveau, qui est celui d'une autre personne. D'où l'étiquette « Reconstruit ».
- **Choisi pour l'image** : le nombre de fibres (540), leur épaisseur, leurs couleurs et les ondes qui les parcourent.

## Limites connues

- Une seule direction par point : là où des faisceaux se croisent, le suivi en perd une partie. La voie motrice n'a presque pas de fibres venant des régions de la main et du visage, et le cingulum s'arrête avant le lobe temporal.
- Une seule personne. Le faisceau arqué droit est plus court que le gauche ; c'est fréquent (S139 dans la [bibliothèque](../../docs/07-bibliotheque.md)), mais une partie de l'écart peut venir du suivi.
- Le calcul peut produire des faisceaux qui n'existent pas (S135). Seuls des faisceaux déjà décrits par les anatomistes sont gardés, avec des règles écrites dans `choisir.py`.

| Fichier | Rôle |
|---|---|
| `fibres.py` | Suit une fibre, l'adoucit, écarte celles qui sont seules |
| `choisir.py` | Les règles de chaque faisceau : régions traversées, régions interdites |
| `caler.py` | Pose l'IRM de diffusion sur l'anatomie, puis cette personne sur notre cerveau. Sert aussi aux [artères](../arteres/README.md) |
| `faisceaux.py` | Le calcul complet, les contrôles et le fichier livré |

## Refaire les faisceaux

Depuis la racine du projet, avec les cinq fichiers de `sub-0001` dans `assets-raw\aomic` (7,7 Mo, [OpenNeuro ds002785](https://openneuro.org/datasets/ds002785)) et les découpes de notre cerveau, faites par `pipeline/cerveau`. Environ deux minutes :

```powershell
.venv\Scripts\python pipeline\faisceaux\faisceaux.py assets-raw\aomic assets-raw\edlow-2019\derive\pieces.npz assets-raw\edlow-2019\derive\cartes.npz essais\l3-cerveau-complet\modeles\faisceaux.json
```

Le programme affiche ses contrôles : superposition des structures avant et après le calage, volume local (toujours positif : rien ne se replie), part des fibres dans le cerveau, longueur et côté de chaque faisceau.

Mettez ensuite le poids et l'empreinte du fichier à jour dans `assets/manifest.json`, construisez le site, refaites les images de la version sans 3D (`node pipeline\legere\images.mjs cerveau`), puis construisez-le une dernière fois.

Tests : `python -m unittest test_fibres test_caler`, depuis ce dossier.
