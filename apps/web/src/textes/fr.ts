import type { VerdictSuite } from '@neuromiwa/content';

export const fr = {
  accueil: {
    titre: 'Votre cerveau et l’IA : que partagent‑ils vraiment ?', // trait d’union insécable
    titreMachine: 'l’IA', // la partie du titre écrite dans la couleur de la machine
    onglet: 'Neuromiwa : le cerveau et l’IA face à face',
    texte: 'Entrez dans un cerveau humain, puis traversez le miroir pour découvrir la machine et voir ce qui la rapproche du cerveau et ce qui l’en distingue.',
    traverser: 'Traverser le miroir',
    commencer: 'Visiter le cerveau',
    description: 'Une visite en 3D à l’intérieur du cerveau humain, face à l’intelligence artificielle : ce qui les rapproche et ce qui les distingue.',
  },
  scenes: { cerveau: 'Le cerveau entier', neurone: 'Un neurone humain', synapse: 'Une synapse humaine', temoin: 'Scène témoin' } as Readonly<Record<string, string>>,
  lieux: {
    crane: 'Dans le crâne, face au cerveau', ouverture: 'Le cortex s’ouvre devant vous', cortex: 'Dans le cortex', coeur: 'Au cœur du cerveau',
    neurone: 'Face à un neurone, dans le cortex', somme: 'Entrée envoyée : envoyez‑en plusieurs de suite', impulsion: 'Seuil franchi : l’impulsion parcourt l’axone', echec: 'Cette vue n’a pas pu se charger. Réessayez dans un instant.',
    synapse: 'Face à une synapse, entre deux neurones', arrivee: 'Impulsion envoyée : elle rejoint le bouton', liberation: 'Les vésicules s’ouvrent, les molécules traversent',
    'plongee-neurone': 'Plongée vers un neurone…', 'plongee-synapse': 'Plongée vers une synapse…', 'remontee-cerveau': 'Remontée vers le cerveau…', 'remontee-neurone': 'Remontée vers le neurone…', // l’échelle où l’on va
    vide: 'Scène vide, pour les essais', attente: 'Chargement du modèle 3D…', texte: 'Version sans 3D', panne: 'La 3D n’a pas pu être chargée. Les textes restent disponibles.',
  } as Readonly<Record<string, string>>,
  boutons: { information: 'Informations', entrer: 'Entrer dans le cerveau', sortir: 'Sortir du cerveau', structures: 'Structures', fermerListe: 'Fermer la liste', fermerCarte: 'Fermer la carte', reglages: 'Réglages', fermer: 'Fermer', charger3d: 'Charger la 3D', incliner: 'Incliner pour explorer', miroir: 'Comparer à l’IA', fermerMiroir: 'Fermer le miroir' },
  passages: { 'cerveau-neurone': 'Voir un neurone', 'neurone-synapse': 'Voir une synapse', 'neurone-cerveau': 'Remonter au cerveau', 'synapse-neurone': 'Remonter au neurone' } as Readonly<Record<string, string>>,
  actions: { neurone: 'Envoyer une entrée', synapse: 'Envoyer une impulsion' } as Readonly<Record<string, string>>,
  // Affichée quand le visiteur vient d’agir, puis quand la cellule répond. Trois : la valeur de la simulation (packages/sim).
  explications: {
    somme: 'Une entrée seule s’efface vite. Rapprochées, elles s’additionnent : dans cette simulation, trois suffisent pour franchir le seuil.',
    impulsion: 'Vos entrées se sont additionnées jusqu’au seuil. Le neurone déclenche alors une impulsion, presque toujours de la même force, puis il lui faut un court repos avant de répondre de nouveau.',
    arrivee: 'L’impulsion parcourt l’axone jusqu’au bouton, puis s’arrête : elle ne saute pas d’un neurone à l’autre.',
    liberation: 'Quelques vésicules s’ouvrent, leurs molécules traversent la fente, puis les récepteurs s’ouvrent. Un signal plus faible que l’impulsion naît dans l’épine. En réalité, ce n’est pas toujours le cas.',
  } as Readonly<Record<string, string>>,
  // Le réglage de la synapse. « poids » : ce que le même geste change du côté de la machine.
  force: {
    titre: 'Force de la synapse', court: 'Force', poids: 'Poids : {v}',
    noms: { faible: 'Faible', moyenne: 'Moyenne', forte: 'Forte' },
    textes: {
      faible: 'Synapse faible : l’épine porte peu de récepteurs. La même impulsion y fait naître un signal plus faible. Dans le cerveau, l’activité peut aussi affaiblir une synapse.',
      moyenne: 'Synapse moyenne : c’est le réglage de départ. Le nombre de récepteurs est choisi pour l’image ; il n’a pas été mesuré sur cette synapse.',
      forte: 'Synapse forte : l’épine porte davantage de récepteurs. La même impulsion y fait naître un signal plus fort. Dans le cerveau, l’activité peut renforcer une synapse.',
    },
  },
  traversee: { titre: 'Introduction', avertissement: 'Vous allez entrer dans un cerveau humain.', entrer: 'Entrer', passer: 'Passer l’introduction', revoir: 'Revoir l’introduction', schematique: 'Dessin schématique', mesure: 'Forme tirée d’une IRM', source: 'Source', charge: 'Chargement du cerveau…', suivante: 'Couche suivante', visiter: 'Commencer la visite' },
  vues: { titre: 'Vues', droite: 'Droite', gauche: 'Gauche', avant: 'Avant', dessus: 'Dessus', dessous: 'Dessous' },
  // Sans 3D : la courbe du neurone et l’image de la structure choisie.
  essai: { titre: 'Tension électrique du neurone', repos: 'Repos', entrees: 'Entrées', duree: '1 ms', note: 'Courbe calculée avec les équations de Hodgkin et Huxley (1952), établies sur l’axone géant du calmar.' },
  images: { cerveau: 'Emplacement dans le cerveau : {nom}', neurone: 'Emplacement dans le neurone : {nom}', synapse: 'Emplacement dans la synapse : {nom}' } as Readonly<Record<string, string>>,
  langues: 'Langue',
  regle: 'Échelle',
  signaux: { cerveau: 'Signaux présentés au ralenti', neurone: 'Signaux 1 000 fois plus lents', synapse: 'Scène très ralentie' } as Readonly<Record<string, string>>,
  miroir: {
    poignee: 'Déplacer le miroir : plus de cerveau ou plus de machine', valeur: 'Cerveau {c} %, machine {m} %', cerveau: 'Cerveau', machine: 'Machine',
    rapproche: 'Points communs', casse: 'Différences', suivante: 'Autre comparaison ({n} sur {total})', autre: 'Voir une autre comparaison',
    illustration: 'Côté machine : une illustration, et non un véritable modèle d’IA.',
    verdicts: { 'meme-principe': 'Même principe, encore débattu', 'ressemblance-partielle': 'Ressemblance partielle', 'hypothese-debattue': 'Hypothèse débattue', 'faux-ami': 'Ressemblance trompeuse', 'sans-equivalent': 'Aucun équivalent connu' } as Readonly<Record<VerdictSuite, string>>,
  },
  carte: {
    savoirPlus: 'En savoir plus', ia: 'Et dans l’IA ?', sources: 'Sources',
    volume: '{v} cm³ dans ce cerveau',
    longueur: '{v} mm de longueur cumulée dans ce neurone',
    mesure: 'Surface mesurée sur l’IRM, limites avec les structures voisines calculées', reconstruit: 'Contour reconstruit par calcul à partir de l’IRM',
    releve: { neurone: 'Tracé relevé sur un neurone humain, surface reconstruite par calcul', synapse: 'Forme relevée au microscope dans un cortex humain, surface adoucie par calcul', 'synapse-fente': 'Place et courbe relevées au microscope, largeur réglée d’après une autre étude' } as Readonly<Record<string, string>>,
    schematique: { neurone: 'Forme dessinée : elle ne figure pas dans le relevé de ce neurone', synapse: 'Forme dessinée : sa taille, sa place et son nombre sont choisis pour l’image' } as Readonly<Record<string, string>>,
  },
  reglages: {
    image: 'Image 3D', auto: 'Automatique', legere: 'Légère', fine: 'Détaillée', texte: 'Texte seul',
    mouvement: 'Mouvement', selonAppareil: 'Selon mon appareil', reduit: 'Réduit',
    source: 'Ce que vous voyez',
    credits: {
      cerveau: 'Ce modèle provient d’une IRM réalisée après le décès d’une femme de 58 ans, sur son cerveau conservé dans le formol (Edlow et al., 2019, CC0). Les structures ont été délimitées par calcul, avec le logiciel SynthSeg.',
      neurone: 'Ce neurone provient du cortex d’une femme adulte. Son tracé a été relevé dans une tranche de tissu (Molnár et al., 2016), puis publié sur NeuroMorpho.Org sous le numéro 107146, avec la licence CC BY 4.0. Nous avons adouci ce tracé et reconstruit la surface des branches.',
      synapse: 'Cette synapse provient du cortex temporal d’une personne opérée de l’épilepsie. Le tissu a été photographié au microscope électronique, puis reconstruit par des équipes de Harvard et de Google : c’est le jeu de données H01 (Shapson‑Coe et al., 2024), publié avec la licence CC BY 4.0. Nous en avons extrait un petit volume, adouci les surfaces et réglé la largeur de la fente d’après une autre étude.',
    } as Readonly<Record<string, string>>,
    illustrations: {
      cerveau: 'Le crâne, les vaisseaux, les fibres, les signaux et les couleurs sont des illustrations.',
      neurone: 'Les épines, la gaine de myéline, les neurones voisins, les signaux et les couleurs sont des illustrations. Les branches les plus fines sont épaissies pour rester visibles.',
      synapse: 'Les vésicules, les récepteurs, les molécules, les signaux et les couleurs sont des illustrations. Les molécules sont fortement grossies. Les mitochondries ne sont pas représentées.',
    } as Readonly<Record<string, string>>,
    medical: 'Ce site a une vocation pédagogique. Il ne fournit aucun avis médical.',
  },
  introuvable: { titre: 'Page introuvable', retour: 'Retour à l’accueil' },
};
export type Textes = typeof fr;
