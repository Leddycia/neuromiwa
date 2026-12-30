# pipeline/lobes

Range chaque point du cortex dans un lobe : frontal, pariétal, temporal ou occipital, à gauche et à droite.

- **Mesuré** : la forme du cortex. Elle ne change pas : ce dossier ajoute seulement une étiquette à chaque sommet du modèle 3D.
- **Calculé** : la place des lobes. Les régions viennent du cerveau d'une autre personne (collection AOMIC, licence CC0 1.0), posées sur le nôtre par le même calage que les [faisceaux](../faisceaux/README.md).
- **Relevé à la main** : le sillon central, qui sépare les lobes frontal et pariétal, suivi sur nos plis (`lignes.py`). Le calcul place ensuite la limite au fond du sillon.

D'où l'étiquette « Reconstruit ». Crédit complet : [CREDITS.md](../../CREDITS.md). Les fichiers de départ restent dans `assets-raw/`, hors du dépôt.

## Limites connues

- Seule la limite entre les lobes frontal et pariétal suit nos plis. Les autres sont posées d'après l'autre personne, à quelques millimètres près. Le lobe occipital et l'arrière du lobe temporal sont les moins sûrs : même dans un manuel, leur limite suit en partie une ligne imaginaire.
- Le cortex cingulaire, sur la face interne, est partagé entre les lobes frontal et pariétal. Certains auteurs en font un lobe à part.
- L'insula, cachée au fond de la scissure latérale, n'est dans aucun des quatre lobes. Elle reste sans couleur.

| Fichier | Rôle |
|---|---|
| `poser.py` | Range les régions par lobe, puis les donne aux points de notre cortex |
| `lignes.py` | Le sillon central, relevé sur nos plis |
| `tracer.py` | Fait descendre la limite au fond du sillon |
| `lobes.py` | Le calcul complet, les contrôles et une étiquette tous les 1 mm |
| `porter.mjs` | Donne une étiquette à chaque sommet des modèles 3D |

## Refaire les lobes

Depuis la racine du projet, avec `sub-0001_desc-aparcaseg_dseg.nii.gz` dans `assets-raw\aomic` ([OpenNeuro ds002785](https://openneuro.org/datasets/ds002785)) et les découpes de notre cerveau, faites par `pipeline/cerveau`. Environ une minute et demie :

```powershell
.venv\Scripts\python pipeline\lobes\lobes.py assets-raw\aomic assets-raw\edlow-2019\derive\pieces.npz assets-raw\edlow-2019\derive\cartes.npz assets-raw\edlow-2019\derive\lobes.json
node pipeline\lobes\porter.mjs assets-raw\edlow-2019\derive\lobes.json essais\l3-cerveau-complet\modeles 150k 300k
```

À refaire si un modèle 3D du cerveau change : le site refuse un fichier qui n'a pas le même nombre de sommets que le modèle.

Mettez ensuite le poids et l'empreinte des deux fichiers à jour dans `assets/manifest.json`, construisez le site, refaites les images de la version sans 3D (`node pipeline\legere\images.mjs cerveau`), puis construisez-le une dernière fois.

Tests, depuis ce dossier : `python -m unittest` et `node --test porter.test.mjs`.
