# Crédits et licences

Neuromiwa appartient à Angie-Reyna Leddycia Saint-Vil, tous droits réservés : voir [LICENSE](LICENSE). Cette page énumère les éléments qui ne lui appartiennent pas. Chacun reste sous sa propre licence, et une licence accordée sur Neuromiwa ne porte pas sur eux.

## Dans le site

| Élément | Licence |
| --- | --- |
| [three.js](https://threejs.org) | MIT |
| [meshoptimizer](https://github.com/zeux/meshoptimizer), décodeur livré avec three.js | MIT |
| [Next.js](https://nextjs.org) et [React](https://react.dev) | MIT |
| [Zod](https://zod.dev), contrôle des fiches | MIT |

## Le cerveau

La forme vient d'une IRM réelle, celle du cerveau d'une femme de 58 ans, publiée sous licence CC0 1.0 :

> Edlow et al., 2019, *Scientific Data*, [doi 10.1038/s41597-019-0254-8](https://doi.org/10.1038/s41597-019-0254-8). Données : [OpenNeuro ds002179](https://openneuro.org/datasets/ds002179).

Les données d'origine ne sont pas dans ce dépôt et restent sous CC0. Les modèles 3D qui en ont été tirés pour Neuromiwa (découpe, nettoyage, allègement, couleurs) font partie de l'Œuvre.

La découpe en structures utilise [SynthSeg](https://github.com/BBillot/SynthSeg) (Billot et al., *Medical Image Analysis*, 2023), sous licence Apache 2.0. Ni l'outil ni ses poids ne sont dans ce dépôt.

Un modèle du [NIH 3D](https://3d.nih.gov/entries/20960) a servi de repère interne pendant les essais. Il n'est ni dans ce dépôt, ni dans le site.

## Le neurone

La forme vient d'un neurone pyramidal humain réel, relevé dans une tranche de cortex et publié sous licence CC BY 4.0 :

> Fichier `Fig1b_140312-1rm6_pyr`, archive Tamas, [NeuroMorpho.Org](https://neuromorpho.org/neuron_info.jsp?neuron_name=Fig1b_140312-1rm6_pyr) n° 107146 (RRID:SCR_002145). Étude : Molnár et al., 2016, *eLife*, [doi 10.7554/eLife.18167](https://doi.org/10.7554/eLife.18167). Base : Tecuatl, Ljungquist, Ascoli, 2024, *FASEB BioAdvances*, [doi 10.1096/fba.2024-00048](https://doi.org/10.1096/fba.2024-00048).

Pour Neuromiwa, le tracé a été adouci et la surface reconstruite ; les épines, la gaine de myéline et les neurones voisins ont été dessinés (`pipeline/neurone/`).

## La synapse

La forme vient d'une synapse humaine réelle, relevée au microscope électronique dans le cortex temporal d'une personne opérée de l'épilepsie, et publiée sous licence CC BY 4.0 :

> Jeu de données [H01](https://h01-release.storage.googleapis.com/landing.html), Google et Harvard, volumes `c3` et synapses `20210729`. Étude : Shapson-Coe et al., 2024, *Science*, [doi 10.1126/science.adk4858](https://doi.org/10.1126/science.adk4858).

Pour Neuromiwa, un cube de 3 micromètres en a été extrait, les surfaces adoucies et la largeur de la fente réglée d'après Yakoubi et al., 2019, *eLife*, [doi 10.7554/eLife.48373](https://doi.org/10.7554/eLife.48373) ; les vésicules, les récepteurs et les molécules ont été dessinés (`pipeline/synapse/`).

## Les canaux et les atomes

La forme des trois protéines vient de structures relevées au microscope électronique et publiées dans la [Protein Data Bank](https://www.rcsb.org) sous licence CC0 1.0 :

> [6J8E](https://www.rcsb.org/structure/6J8E), canal à sodium humain Nav1.2 : Pan et al., 2019, *Science*, [doi 10.1126/science.aaw2999](https://doi.org/10.1126/science.aaw2999).
>
> [9O10](https://www.rcsb.org/structure/9O10), canal à potassium humain Kv2.1 : Mandala et MacKinnon, 2025, *PNAS*, [doi 10.1073/pnas.2426744122](https://doi.org/10.1073/pnas.2426744122).
>
> [7EOS](https://www.rcsb.org/structure/7EOS), récepteur NMDA humain GluN1-GluN2A : Wang et al., 2021, *Neuron*, [doi 10.1016/j.neuron.2021.05.031](https://doi.org/10.1016/j.neuron.2021.05.031).

Pour Neuromiwa, la surface des protéines a été calculée depuis leurs atomes, et la toxine de 6J8E retirée ; la membrane, les ions, leur trajet et l'ouverture des canaux ont été dessinés (`pipeline/canaux/`).

## La tête de l'entrée

Le buste part du corps de base de [MakeHuman](http://www.makehumancommunity.org), distribué avec [MPFB2](https://github.com/makehumancommunity/mpfb2) sous licence CC0 1.0. Il a été composé, taillé et peint dans Blender (`pipeline/entree/`). Six visages types y sont mélangés : ce n'est le portrait de personne. Les fichiers d'origine, leur provenance et leur licence sont dans `pipeline/entree/makehuman/`.

## Sources scientifiques

Les publications citées dans les fiches appartiennent à leurs auteurs et à leurs éditeurs. Elles sont référencées dans [la bibliothèque](docs/07-bibliotheque.md), jamais reproduites.

## Outils de fabrication

[Blender](https://www.blender.org) (GPL) et des bibliothèques Python libres, listées dans `pipeline/cerveau/requirements.txt`, servent à fabriquer les modèles. Ils ne sont pas livrés avec le site.
