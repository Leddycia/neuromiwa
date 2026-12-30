# 2. Socle scientifique

La crédibilité est le produit. Règle unique : **aucune affirmation publiée sans source, sans verdict et sans relecteur humain.**

## Étiquettes de fidélité (sur chaque objet 3D)

| Étiquette | Sens | Exemple |
|---|---|---|
| **Mesuré** | Géométrie issue de données réelles | Neurone tiré de NeuroMorpho ou de H01 |
| **Reconstruit** | Données réelles complétées ou simplifiées | Régions du cerveau lissées et allégées |
| **Schématique** | Dessiné pour expliquer | Vésicules agrandies, réseau artificiel |

L'étiquette précise aussi l'espèce (humain, souris) et l'échelle réelle.

## Verdicts des comparaisons (dans Miwa)

| Verdict | Quand l'utiliser |
|---|---|
| **Même principe** | Le même calcul est soutenu par des expériences |
| **Ressemblance partielle** | Un point commun réel, des différences importantes |
| **Hypothèse débattue** | Des résultats existent, l'interprétation est contestée |
| **Faux ami** | Même mot ou même image, mécanisme différent |

## Registre des analogies, version 0

À faire valider. « Où ça casse » est obligatoire pour chaque ligne.

| # | Cerveau et machine | Verdict | Ce qui rapproche | Où ça casse | Sources |
|---|---|---|---|---|---|
| A1 | Dopamine et erreur de prédiction en apprentissage par renforcement | Même principe (débat ouvert) | Des neurones à dopamine signalent l'écart entre récompense prévue et reçue | Observé surtout chez l'animal, avec quelques enregistrements chez des patients atteints de la maladie de Parkinson. Une étude de 2022 conteste cette lecture, une autre de 2025 la défend. La dopamine a d'autres rôles | S4, S5, S26, contre : S18, réponse : S19 |
| A2 | Neurone et neurone artificiel | Ressemblance partielle | Tous deux combinent des entrées et produisent une sortie | Un vrai neurone intègre ses entrées dans le temps et dans ses dendrites, puis émet des impulsions. Pour imiter un *modèle détaillé* d'un seul neurone pyramidal, une étude a utilisé un réseau de 5 à 8 couches ; une autre y parvient avec un modèle bien plus compact. Le nombre de couches dépend donc de l'outil, ce n'est pas une mesure du neurone | S3, S22 |
| A3 | Synapse et poids | Ressemblance partielle | Tous deux règlent l'influence d'une entrée | La synapse montrée ici est chimique ; il existe aussi des synapses électriques. Sa transmission est en partie aléatoire et sa force change avec le temps : chez le rat, on estime qu'elle peut prendre au moins 26 niveaux distincts. Le poids est un nombre, en général figé pendant l'utilisation du modèle | S15, S17 |
| A4 | Voie visuelle et réseau convolutif | Hypothèse débattue | Les couches d'un réseau performant prédisent l'activité de V4 et du cortex inférotemporal | Bien prédire ne prouve pas que le mécanisme est le même | S6, contre : S7 |
| A5 | Langage et grand modèle de langage | Hypothèse débattue | Certains modèles prédisent presque toute la variance *explicable* de l'activité pendant la lecture | Une réanalyse des mêmes données attribue une grande partie du score à un effet trivial | S8, contre : S9 |
| A6 | Plasticité et rétropropagation | Hypothèse débattue | Les deux modifient les connexions pour s'améliorer | La rétropropagation stricte paraît peu plausible en biologie ; des versions approchées sont proposées | S10 |
| A7 | Hippocampe et transformer | Hypothèse débattue | Un transformer à encodage de position récurrent reproduit des cellules de lieu et de grille | Résultat de simulation, pas une preuve biologique | S11 |
| A8 | Attention humaine et « attention » des transformers | Faux ami | L'idée de donner plus de poids à certaines informations | L'attention humaine répartit des ressources limitées ; celle du transformer est une moyenne pondérée | S12 |
| A9 | Potentiel d'action et signal binaire (0 ou 1) | Faux ami | Une allure « tout ou rien » | Dans une puce classique, les 0 et les 1 suivent une horloge ; le neurone n'a pas d'horloge centrale, et le moment de ses décharges peut porter de l'information (montré chez l'humain dans les nerfs du toucher) | S16 ; côté puce : à compléter |
| A10 | Étudier un circuit : neurosciences et IA | Ressemblance partielle | Même démarche de recherche : couper ou activer une pièce pour comprendre son rôle. La ressemblance porte sur la méthode, pas sur les circuits | Dans GPT-2 small, 26 têtes d'attention rendent compte d'une tâche précise, avec des lacunes reconnues par les auteurs. La méthode a ses limites : appliquées à un microprocesseur bien connu, des analyses courantes en neurosciences n'ont pas suffi à en décrire le fonctionnement | S13, limites : S23 |
| A11 | Couche du cortex et couche d'un réseau | Faux ami | Le mot, et l'image d'un empilement | Une couche du cortex est une strate de tissu, reliée aux autres par des boucles ; une couche de réseau est une étape de calcul. Dans les modèles de vision, elle se compare plutôt à une aire entière | S6, S20, S21, S67 |
| A12 | Canal ionique et transistor | Ressemblance partielle | Une tension commande le passage d'un courant, qui augmente très vite avec elle | Un canal change de forme et laisse passer des ions ; un transistor ne bouge pas et fait circuler des électrons. Tous les canaux ne répondent pas à la tension, et un transistor ne se compare pas à une synapse | S133, S127 |
| A13 | Impulsion et valeur d'activation | Ressemblance partielle | Toutes deux transmettent un résultat aux neurones suivants | L'impulsion est un événement bref, presque toujours de même force, et son instant peut porter de l'information (montré chez l'humain dans les nerfs du toucher). L'activation est un nombre, recalculé à chaque passage | S16, S67, S108 |
| A14 | Corps calleux et modèle réparti sur plusieurs processeurs | Ressemblance partielle | Deux parties travaillent ensemble et échangent leurs résultats | Répartir un modèle sert à gagner de la place et du temps, et le partage se choisit librement ; certaines fonctions du cerveau dépendent davantage d'un hémisphère | S136, S139, S141 |
| A15 | Faisceau arqué et liaison entre les deux parties du premier Transformer | Ressemblance partielle | Une liaison réunit ce qui lit et ce qui écrit | Dans le cerveau, ces liaisons sont plus nombreuses et plus complexes ; beaucoup de modèles récents n'ont gardé qu'une seule partie | S68, S87, S138, S139 |
| A16 | Cingulum et connexion résiduelle | Ressemblance partielle | Une longue liaison que d'autres rejoignent tout au long du trajet | Ressemblance de forme : la connexion résiduelle additionne des nombres, une fibre transmet son propre signal | S68, S140, S142 |
| A17 | Artères et alimentation électrique d'un processeur | Ressemblance partielle | L'alimentation suit le travail : plus de sang vers les régions actives, plus de courant quand le processeur calcule plus | Le sang transporte de l'oxygène et du sucre, que les cellules transforment en énergie ; l'électricité fournit directement la sienne. Une région privée de sang peut mourir, un modèle enregistré reste intact | S146, S147, S150 |

## Chiffres retenus

| Fait | Valeur | Source |
|---|---|---|
| Neurones, cerveau humain adulte (4 hommes) | 86,1 ± 8,1 milliards ; intervalle de confiance à 95 % de la moyenne : environ 73 à 99 milliards | S1, S24 |
| Cellules non neuronales | 84,6 ± 9,8 milliards | S1 |
| Part des neurones située dans le cortex cérébral | 19 % (pour 82 % de la masse) | S1 |
| 1 mm³ de cortex temporal humain (prélevé lors d'une opération de l'épilepsie) | Environ 57 000 cellules, 150 millions de synapses, 1,4 Po de données | S2 |
| Énergie du cerveau (estimations) | Environ 20 W de glucose pour le cerveau entier. Selon un bilan théorique, le cortex utiliserait 0,1 W d'ATP pour le calcul et 3,5 W pour la communication à longue distance. Ces valeurs ne se soustraient pas : elles ne mesurent pas la même chose | S14 |

Ces chiffres corrigent deux idées reçues. « 100 milliards de neurones » est un arrondi supérieur à la meilleure estimation, qui repose sur quatre cerveaux seulement. « Dix fois plus de cellules gliales » est faux pour le cerveau entier : il y en a au plus environ autant que de neurones (S25). Le rapport varie selon les régions : dans l'échantillon H01, les cellules gliales sont deux fois plus nombreuses (S2).

**Vitesse de l'onde électrique.** Axones humains des neurones pyramidaux superficiels, sur tranches : 0,85 ± 0,39 m/s (S28). Pour les fibres gainées du cerveau humain, aucune mesure directe vérifiée : ne pas afficher de chiffre.

**Ajouts du 23/12/2026** : fente synaptique de 14 à 16 nm (S29), cortex de 1,8 à 4,5 mm (S30), cuir chevelu et os d'environ 7 et 6 mm sur une seule personne (S31). Le détail et les valeurs encore non vérifiées sont dans la note sur les échelles.

**Ajouts du 26/12/2026, la synapse.** Les vésicules s'ouvrent en moins d'une milliseconde après l'entrée du calcium (S114). Les récepteurs du glutamate sont des canaux que la molécule ouvre (S116). Taille des vésicules et des récepteurs : seulement chez les rongeurs dans les sources lues (S115), donc aucun chiffre affiché. À l'écran, les molécules sont fortement grossies et la scène très ralentie : le site le dit.

**Ajouts du 28/12/2026, la force d'une synapse.** Le visiteur choisit une synapse faible, moyenne ou forte. Ce qui est établi : le nombre et l'efficacité des récepteurs AMPA règlent la force d'une synapse, dans les deux sens (S123) ; une petite épine fortement stimulée grossit et répond davantage (S124, résumé lu, tissu de rongeur). Ce qui est choisi pour l'image : le nombre de récepteurs (13, 26 ou 44), l'éclat de la réponse et le poids affiché côté machine (0,2, 0,5 ou 0,8). Le site le dit au réglage moyen, et n'écrit jamais qu'une synapse égale un poids.

**Ajouts du 28/12/2026, les artères.** Chez 94 personnes en bonne santé, le cerveau reçoit au repos 717 ± 123 mL de sang par minute : 72 % par les carotides, 28 % par les vertébrales. De chaque côté, l'artère cérébrale moyenne en transporte environ 21 %, l'antérieure 12 % et la postérieure 8 % (S144). Le cercle de Willis diffère du modèle des livres chez 68 % des personnes environ, avec de grands écarts entre les études (S145) : écrire « plus d'une personne sur deux ».

**Ajouts du 28/12/2026, les couches du cortex.** La couche 1 reçoit les branches des neurones plus profonds (S151). Les couches 2 et 3 sont plus étendues et plus variées chez l'humain que chez la souris (S152). La couche 5 porte de grands neurones, dont la branche principale peut traverser presque tout le cortex (S151, S154). Une partie de la couche 6 envoie des signaux au thalamus (S155). Prudence sur l'ordre : le schéma « 4, puis 2 et 3, puis 5 et 6 » (S21) est établi surtout chez le chat, et chez le rat les couches 5 et 6 répondent encore quand la couche 4 est bloquée (S153). Écrire « entrée principale », jamais « entrée unique ». À l'écran, l'ordre et la vitesse du signal sont choisis pour l'image. Les nombres de cellules affichés valent pour ce fragment, pas pour tout le cortex.

**Ajouts du 30/12/2026, les lobes.** Quatre lobes par hémisphère ; le sillon central sépare le frontal du pariétal, le sillon latéral sépare le temporal de ceux du dessus, et le sillon pariéto-occipital se voit surtout sur la face interne (S80). Sur le côté, le lobe occipital n'a pas de limite nette (S80) : le site le dit, dans sa fiche et sur la carte. L'insula, cachée au fond du sillon latéral (S158), n'est rangée ici dans aucun lobe. Les limites viennent des régions de Desikan (S157) chez une autre personne (S134) ; seule la limite entre les lobes frontal et pariétal suit les plis du cerveau montré. Un lobe n'est pas une fonction : ne jamais écrire « le lobe de la vision » ou « le lobe de la mémoire ». Prudences : le rôle du cortex préfrontal selon S160 et S161 est une théorie ; la région des visages est observée chez 12 personnes sur 15 (S164), et son interprétation reste discutée (S80). Côté IA, S159, S162 et S163 montrent des ressemblances obtenues par entraînement, pas une preuve que le cerveau calcule de la même façon. Méthode et contrôles : [pipeline/lobes](../pipeline/lobes/README.md).

**Femmes et hommes.** Le cerveau des hommes est en moyenne environ 11 % plus volumineux ; à taille égale, les différences sont petites et vont dans les deux sens (S32, S33, S117). Texte à employer et formules interdites : plan, partie G. **Ajout du 28/12/2026, le graphique.** Volumes sans les ventricules, sexe déclaré : 12,5 % d'écart moyen et 44 % de recouvrement chez 927 adultes de 19 à 26 ans (S134), 11,2 % et 60 % chez 464 adultes de 21 à 89 ans (S156). Les deux études ne se comparent pas entre elles : appareils et âges différents. Détail et limites : [pipeline/groupes](../pipeline/groupes/README.md).

**Ajouts du 29/12/2026, le neurone artificiel à régler.** Le visiteur choisit trois entrées (de 0 à 1) et trois poids (de −1 à 1), et le calcul s'écrit en entier. Ce qui est établi : chaque entrée est multipliée par son poids, tout est additionné, puis une règle d'activation donne le résultat ; la règle ReLU garde la somme si elle dépasse 0, et donne 0 sinon (S85, section 4.1). Ce qui est simplifié, et dit sur la carte : le biais, un nombre fixe ajouté à la somme, n'est pas dessiné ; il existe d'autres règles que ReLU ; dans une vraie IA, les poids sont réglés pendant l'apprentissage. Dans la 3D, l'épaisseur d'un trait suit la taille du poids, le violet marque un poids négatif, et l'éclat du résultat ne monte plus au-delà de 1,5. Ne jamais écrire que ReLU est la règle la plus courante : la source lue ne le dit pas.

## Parcours prévus

| Parcours | Question | Analogies | Phase |
|---|---|---|---|
| **Premye Plonje** | Comment un signal voyage-t-il ? | A2, A3 | 2 |
| **Voir** | Que se passe-t-il quand je reconnais un visage ? | A4 | 3 |
| **Décider** | Pourquoi une surprise m'apprend-elle quelque chose ? | A1 | 3 |
| **Lire** | Mon cerveau lit-il comme ChatGPT ou Claude ? | A5, A8 | 3 |
| **Apprendre** | Qu'est-ce qui change quand j'apprends ? | A3, A6 | 3 |
| **Se souvenir** | Comment le cerveau retient-il un lieu ? | A7 | 4 |
| **Dépenser** | Que consomment un cerveau et une puce ? | Fiche énergie à créer (côté machine à sourcer) | 4 |
| **Salle des mythes** | « On n'utilise que 10 % du cerveau », « l'IA pense comme nous » | Toutes | 3 |

## Processus de validation

1. Rédaction de la fiche avec ses sources.
2. Contrôle automatique : source, verdict, étiquette et trois langues présents.
3. Relecture par un spécialiste des neurosciences **et** un spécialiste de l'IA.
4. Relecture du créole par une personne compétente en vocabulaire scientifique.
5. Publication avec date et nom des relecteurs, puis révision annuelle.

Le site est éducatif. Il ne pose aucun diagnostic et ne collecte aucune donnée de santé.

## Sources

Lues pour l'essentiel sous forme de résumés officiels (Europe PMC, arXiv), pas d'articles complets. La lecture complète fait partie de la validation.

- S1. Azevedo et al., 2009, *J. Comp. Neurol.* [10.1002/cne.21974](https://doi.org/10.1002/cne.21974)
- S2. Shapson-Coe et al., 2024, *Science*. [10.1126/science.adk4858](https://doi.org/10.1126/science.adk4858)
- S3. Beniaguev et al., 2021, *Neuron*. [10.1016/j.neuron.2021.07.002](https://doi.org/10.1016/j.neuron.2021.07.002)
- S4. Schultz, Dayan, Montague, 1997, *Science*. [10.1126/science.275.5306.1593](https://doi.org/10.1126/science.275.5306.1593)
- S5. Dabney et al., 2020, *Nature*. [10.1038/s41586-019-1924-6](https://doi.org/10.1038/s41586-019-1924-6)
- S6. Yamins et al., 2014, *PNAS*. [10.1073/pnas.1403112111](https://doi.org/10.1073/pnas.1403112111)
- S7. Bowers et al., 2022, *Behav. Brain Sci.* [10.1017/S0140525X22002813](https://doi.org/10.1017/S0140525X22002813)
- S8. Schrimpf et al., 2021, *PNAS*. [10.1073/pnas.2105646118](https://doi.org/10.1073/pnas.2105646118)
- S9. « What Are Large Language Models Mapping to in the Brain? », 2024, prépublication. [arXiv 2406.01538](https://arxiv.org/abs/2406.01538)
- S10. Lillicrap et al., 2020, *Nat. Rev. Neurosci.* [10.1038/s41583-020-0277-3](https://doi.org/10.1038/s41583-020-0277-3)
- S11. Whittington, Warren, Behrens, 2021, prépublication. [arXiv 2112.04035](https://arxiv.org/abs/2112.04035)
- S12. Lindsay, 2020, *Front. Comput. Neurosci.* [10.3389/fncom.2020.00029](https://doi.org/10.3389/fncom.2020.00029)
- S13. « Interpretability in the Wild », 2022, prépublication. [arXiv 2211.00593](https://arxiv.org/abs/2211.00593)
- S14. Levy, Calvert, 2021, *PNAS*. [10.1073/pnas.2008173118](https://doi.org/10.1073/pnas.2008173118)
- S15. Bartol et al., 2015, *eLife*. [10.7554/eLife.10778](https://doi.org/10.7554/eLife.10778)
- S16. Johansson, Birznieks, 2004, *Nat. Neurosci.* [10.1038/nn1177](https://doi.org/10.1038/nn1177)
- S17. Pereda, 2014, *Nat. Rev. Neurosci.* [10.1038/nrn3708](https://doi.org/10.1038/nrn3708)
- S18. Jeong et al., 2022, *Science*. [10.1126/science.abq6740](https://doi.org/10.1126/science.abq6740)
- S19. Qian et al., 2025, *Nat. Neurosci.* [10.1038/s41593-025-01915-4](https://doi.org/10.1038/s41593-025-01915-4)
- S20. Horton, Adams, 2005, *Phil. Trans. R. Soc. B*. [10.1098/rstb.2005.1623](https://doi.org/10.1098/rstb.2005.1623)
- S21. Douglas, Martin, 2004, *Annu. Rev. Neurosci.* [10.1146/annurev.neuro.27.070203.144152](https://doi.org/10.1146/annurev.neuro.27.070203.144152)
- S22. « The Expressive Leaky Memory Neuron », 2023. [arXiv 2306.16922](https://arxiv.org/abs/2306.16922)
- S23. Jonas, Kording, 2017, *PLoS Comput. Biol.* [10.1371/journal.pcbi.1005268](https://doi.org/10.1371/journal.pcbi.1005268)
- S24. Goriely, 2025, *Brain*. [10.1093/brain/awae390](https://doi.org/10.1093/brain/awae390)
- S25. von Bartheld et al., 2016, *J. Comp. Neurol.* [10.1002/cne.24040](https://doi.org/10.1002/cne.24040)
- S26. Zaghloul et al., 2009, *Science*. [10.1126/science.1167342](https://doi.org/10.1126/science.1167342)
- S27. Ding et al., 2016, *Journal of Comparative Neurology*, atlas d'un cerveau adulte de femme, dont dérive le modèle NIH. [doi 10.1002/cne.24080](https://doi.org/10.1002/cne.24080)
- S28. Axones humains et de rat, *eLife*, 2025. [doi 10.7554/eLife.93781](https://doi.org/10.7554/eLife.93781)
- S29. Yakoubi et al., 2019, *eLife*, synapses de la couche 4, cortex temporal humain. [doi 10.7554/eLife.48373](https://doi.org/10.7554/eLife.48373)
- S30. Wagstyl et al., 2020, *PLOS Biology*. [doi 10.1371/journal.pbio.3000678](https://doi.org/10.1371/journal.pbio.3000678)
- S31. Strangman et al., 2014, *NeuroImage* (résumé lu), un seul individu. [doi 10.1016/j.neuroimage.2013.04.090](https://doi.org/10.1016/j.neuroimage.2013.04.090)
- S32. Eliot et al., 2021, *Neuroscience and Biobehavioral Reviews* (résumé lu). [doi 10.1016/j.neubiorev.2021.02.026](https://doi.org/10.1016/j.neubiorev.2021.02.026)
- S33. Ritchie et al., 2018, *Cerebral Cortex*, 5 216 adultes. [doi 10.1093/cercor/bhy109](https://doi.org/10.1093/cercor/bhy109)
- S34. Edlow et al., 2019, *Scientific Data*, IRM à 0,1 mm d'un cerveau entier. [doi 10.1038/s41597-019-0254-8](https://doi.org/10.1038/s41597-019-0254-8)
- À partir de S35 : voir la [bibliothèque](07-bibliotheque.md), qui reprend aussi S1 à S34.
