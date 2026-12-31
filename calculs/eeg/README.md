# L'EEG, en Python

Ce programme prépare l'EEG montré sur la page [Lire un EEG](https://neuromiwa.vercel.app/fr/eeg/) et mesure la force de ses ondes. Le site refait la mesure en TypeScript ([`packages/sim/src/ondes.ts`](../../packages/sim/src/ondes.ts)), et un essai compare les deux.

## Les données

Deux enregistrements d'une même personne, au repos, yeux fermés puis yeux ouverts : sujet `sub-004`, première visite, étude [OpenNeuro ds005385](https://openneuro.org/datasets/ds005385) (Getzmann et al., 2024, [doi 10.1038/s41597-024-03797-w](https://doi.org/10.1038/s41597-024-03797-w)), licence CC0 1.0.

Ce sujet est le premier de la liste qui a entre 20 et 35 ans et un enregistrement sans coupure. Il a été choisi avant d'avoir vu son EEG, comme le passage montré.

Les fichiers d'origine (54 Mo) ne sont pas dans ce dépôt. Pour refaire l'extrait, placer dans `assets-raw/ds005385/` les fichiers `sub-004_ses-1_task-EyesClosed_acq-pre_eeg.edf` et `sub-004_ses-1_task-EyesOpen_acq-pre_eeg.edf`.

## Le calcul

1. Lire le capteur Oz, à l'arrière de la tête, mesuré par rapport à FCz.
2. Retirer les variations plus lentes que 0,3 Hz, puis passer de 1 000 à 128 mesures par seconde.
3. Garder 64 secondes, à partir de la 60e : c'est l'extrait du site, [`extrait.json`](../../packages/scenes/src/eeg/extrait.json).
4. Séparer les ondes en cinq bandes avec une transformée de Fourier.
5. Mesurer la force de chaque bande : sa valeur efficace, en microvolts.

## Résultats

| Bande | Yeux fermés | Yeux ouverts |
|---|---|---|
| Delta, 0,5 à 4 Hz | 9,6 µV | 11,1 µV |
| Thêta, 4 à 8 Hz | 3,5 µV | 4,7 µV |
| Alpha, 8 à 12 Hz | 14,5 µV | 2,8 µV |
| Bêta, 12 à 30 Hz | 4,4 µV | 3,1 µV |
| Gamma, 30 à 45 Hz | 1,8 µV | 1,9 µV |

Le site trouve les mêmes forces, à moins d'un millième de microvolt près. Deux autres méthodes courantes donnent presque les mêmes : à moins de 5 % avec celle de Welch, à moins de 10 % avec un filtre de Butterworth.

## Limites

- Une seule personne, un seul capteur, 64 secondes : ces chiffres ne valent pas pour tout le monde.
- Rien n'a été retiré de l'extrait, ni mouvement ni clignement. Un grand pic apparaît vers la 49e seconde, yeux fermés. Yeux ouverts, un capteur du front (Fp1) relève environ six fois plus de grands pics, sans doute des clignements : ils peuvent renforcer les ondes delta et thêta.
- Au-dessus de 20 Hz, une grande partie du signal peut venir des muscles (Whitham et al., 2007, [doi 10.1016/j.clinph.2007.04.027](https://doi.org/10.1016/j.clinph.2007.04.027)).
- Les limites des bandes varient d'une étude à l'autre. Celles-ci viennent de l'étude d'origine, sauf le haut de gamma, fixé ici à 45 Hz pour éviter le parasite du courant électrique, à 50 Hz.

## Commandes

Depuis la racine du projet, avec Python, NumPy et SciPy, et pytest pour les contrôles :

```sh
python calculs/eeg/eeg.py              # affiche le tableau des résultats
python calculs/eeg/eeg.py --reference  # refait reference.json, comparé au calcul du site
python calculs/eeg/eeg.py --extrait    # refait l'extrait, si les fichiers d'origine sont là
python -m pytest calculs/eeg
```
