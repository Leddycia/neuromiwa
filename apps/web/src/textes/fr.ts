import type { VerdictSuite } from '@neuromiwa/content';

// Une chose, un mot : le côté comparé s’appelle toujours « l’IA », un bouton dit ce qu’il fait, et un mot savant est expliqué là où il apparaît.
export const fr = {
  accueil: {
    titre: 'Votre cerveau et l’IA se ressemblent‑ils vraiment ?', // trait d’union insécable
    titreMachine: 'l’IA', // la partie du titre écrite dans la couleur de l’IA
    onglet: 'Neuromiwa : comparer le cerveau humain et l’IA en 3D',
    texte: 'Explorez un cerveau humain en 3D, jusqu’aux molécules de ses neurones. Puis comparez‑le à l’intelligence artificielle : ce qui se ressemble, et ce qui diffère.',
    traverser: 'Comparer à l’IA',
    commencer: 'Explorer le cerveau',
    description: 'Explorez un cerveau humain en 3D, du cerveau entier jusqu’à ses molécules, et comparez‑le à l’intelligence artificielle : points communs et différences.',
  },
  scenes: { cerveau: 'Le cerveau humain', cortex: 'Un fragment de cortex humain', neurone: 'Un neurone humain', synapse: 'Une synapse humaine', canaux: 'Des molécules humaines', temoin: 'Scène témoin' } as Readonly<Record<string, string>>,
  lieux: {
    crane: 'Vu de l’extérieur', ouverture: 'Entrée dans le cortex, la couche extérieure du cerveau', cortex: 'Dans le cortex, la couche extérieure du cerveau', coeur: 'Sous le cortex, à l’intérieur du cerveau',
    couches: 'Les six couches du cortex, de la surface à la substance blanche',
    neurone: 'Une cellule nerveuse, dans le cortex', somme: 'Signal reçu : envoyez‑en vite d’autres', impulsion: 'Seuil atteint : le neurone envoie une impulsion électrique', echec: 'Cette vue n’a pas pu se charger. Réessayez dans un instant.',
    synapse: 'L’endroit où deux neurones communiquent', arrivee: 'Impulsion envoyée : elle rejoint la synapse', liberation: 'Des molécules passent vers l’autre neurone',
    canaux: 'Trois canaux : des protéines qui laissent passer des ions', sodium: 'Le canal à sodium s’ouvre : le sodium entre', potassium: 'Le canal à potassium s’ouvre : le potassium sort', nmda: 'Le glutamate ouvre le récepteur NMDA',
    'plongee-cortex': 'Zoom sur le cortex…', 'plongee-neurone': 'Zoom sur un neurone…', 'plongee-synapse': 'Zoom sur une synapse…', 'plongee-canaux': 'Zoom sur des molécules…', 'remontee-cortex': 'Retour au cortex…', 'remontee-synapse': 'Retour à la synapse…', 'remontee-cerveau': 'Retour au cerveau…', 'remontee-neurone': 'Retour au neurone…', // l’échelle où l’on va
    vide: 'Scène vide, pour les essais', attente: 'Chargement de la 3D…', texte: 'Version sans 3D', panne: 'La 3D n’a pas pu être chargée. Les textes restent disponibles.',
  } as Readonly<Record<string, string>>,
  ici: { titre: 'Vous êtes ici', cortex: 'Lobe temporal', neurone: 'Cortex', synapse: 'Lobe temporal', canaux: 'Membrane d’un neurone' } as Readonly<Record<string, string>>, // le petit cerveau du coin : d’où vient ce que l’on voit
  boutons: { information: 'Informations', entrer: 'Entrer dans le cerveau', sortir: 'Sortir du cerveau', structures: 'Liste des parties', fermerListe: 'Fermer la liste', fermerCarte: 'Fermer la carte', angle: 'Changer d’angle', fermer: 'Fermer', charger3d: 'Afficher en 3D', incliner: 'Activer l’inclinaison', miroir: 'Comparer à l’IA', fermerMiroir: 'Fermer la comparaison' },
  actions: { neurone: 'Envoyer un signal', synapse: 'Envoyer une impulsion', canaux: 'Envoyer une impulsion' } as Readonly<Record<string, string>>,
  // Affichée quand le visiteur vient d’agir, puis quand la cellule répond. Trois : la valeur de la simulation (packages/sim).
  explications: {
    somme: 'Un signal seul s’efface vite. Des signaux rapprochés s’additionnent : dans cette simulation, trois suffisent pour atteindre le seuil, le niveau à partir duquel le neurone répond.',
    impulsion: 'Vos signaux se sont additionnés jusqu’au seuil. Le neurone envoie alors une impulsion électrique, l’influx nerveux, le long de l’axone, son prolongement. Elle a presque toujours la même force. Il faut un court repos avant la suivante.',
    arrivee: 'L’impulsion électrique suit l’axone du premier neurone jusqu’à la synapse, puis s’arrête : elle ne saute pas d’un neurone à l’autre. Des molécules prennent le relais.',
    liberation: 'Quelques petites bulles, les vésicules, s’ouvrent et libèrent des molécules. Celles‑ci font naître dans l’autre neurone un petit signal électrique, bien plus faible que l’impulsion. En réalité, il arrive qu’aucune bulle ne s’ouvre.',
    sodium: 'La tension électrique change, et le canal à sodium s’ouvre. Des ions sodium, des atomes chargés, entrent dans le neurone.',
    potassium: 'Puis le canal à potassium s’ouvre : des ions potassium sortent, et le neurone revient au repos.',
    nmda: 'Ailleurs, dans une synapse, une molécule, le glutamate, ouvre le récepteur NMDA : du sodium et du calcium entrent. Ces trois protéines sont réunies pour l’image.',
  } as Readonly<Record<string, string>>,
  // Le réglage de la synapse. « poids » : ce que le même geste change du côté de l’IA.
  force: {
    titre: 'Force de la synapse', court: 'Force', poids: 'Poids : {v}',
    noms: { faible: 'Faible', moyenne: 'Moyenne', forte: 'Forte' },
    textes: {
      faible: 'Synapse faible : l’épine porte peu de récepteurs. La même impulsion y fait naître un signal plus faible. Dans le cerveau, l’activité peut aussi affaiblir une synapse.',
      moyenne: 'Synapse moyenne : c’est le réglage de départ. Le nombre de récepteurs est choisi pour l’image ; il n’a pas été mesuré sur cette synapse.',
      forte: 'Synapse forte : l’épine porte davantage de récepteurs. La même impulsion y fait naître un signal plus fort. Dans le cerveau, l’activité peut renforcer une synapse.',
    },
  },
  traversee: { titre: 'Introduction', avertissement: 'Vous allez traverser la tête, de la peau jusqu’au cerveau.', entrer: 'Entrer', passer: 'Passer l’introduction', revoir: 'Revoir l’introduction', schematique: 'Dessin schématique', mesure: 'Forme réelle, tirée d’une IRM', source: 'Source', charge: 'Chargement du cerveau…', suivante: 'Couche suivante', visiter: 'Explorer le cerveau' },
  vues: { droite: 'Côté droit', gauche: 'Côté gauche', avant: 'De face', dessus: 'De dessus', dessous: 'De dessous' },
  // Sans 3D : la courbe du neurone et l’image de la structure choisie.
  essai: { titre: 'Tension électrique du neurone', repos: 'Repos', entrees: 'Signaux reçus', duree: '1 ms', note: 'Courbe calculée, et non mesurée sur ce neurone. Elle suit les équations publiées en 1952 par Hodgkin et Huxley, établies sur l’axone géant du calmar.' },
  images: { cerveau: 'Emplacement dans le cerveau : {nom}', cortex: 'Emplacement dans le cortex : {nom}', neurone: 'Emplacement dans le neurone : {nom}', synapse: 'Emplacement dans la synapse : {nom}', canaux: 'Emplacement dans la membrane : {nom}' } as Readonly<Record<string, string>>,
  langues: 'Langue',
  regle: 'Échelle',
  signaux: { cerveau: 'Signaux montrés au ralenti', cortex: 'Signaux montrés au ralenti', neurone: 'Signaux ralentis 1 000 fois', synapse: 'Mouvements très ralentis', canaux: 'Mouvements très ralentis' } as Readonly<Record<string, string>>,
  miroir: {
    poignee: 'Faire glisser : plus de cerveau ou plus d’IA', valeur: 'Cerveau {c} %, IA {m} %', cerveau: 'Cerveau', machine: 'IA',
    rapproche: 'Points communs', casse: 'Différences', suivante: 'Voir une autre ({n} sur {total})', autre: 'Voir une autre comparaison',
    illustration: 'L’image de l’IA est un dessin : une IA est un programme, elle n’a pas de forme réelle.',
    verdicts: { 'meme-principe': 'Probablement le même principe', 'ressemblance-partielle': 'Ressemblance partielle', 'hypothese-debattue': 'Ressemblance encore débattue', 'faux-ami': 'Ressemblance trompeuse', 'sans-equivalent': 'Aucun équivalent connu' } as Readonly<Record<VerdictSuite, string>>,
  },
  // Le neurone artificiel que l’on règle, du côté de l’IA.
  neuroneIA: {
    bouton: 'Régler l’IA', titre: 'Régler le neurone artificiel', entree: 'Entrée {n}', poids: 'Poids {n}', resultat: 'Résultat : {v}', sortie: 'Résultat',
    formule: 'Chaque entrée est multipliée par son poids, puis tout est additionné.',
    positif: 'La somme dépasse 0 : elle devient le résultat.', nul: 'La somme ne dépasse pas 0 : le résultat est 0.',
    note: 'Exemple simplifié. D’habitude, un nombre fixe, le biais, s’ajoute à la somme. La règle utilisée s’appelle ReLU ; il en existe d’autres. Dans une vraie IA, les poids sont réglés pendant l’apprentissage.',
  },
  reglable: {
    consigne: 'Choisissez un essai ou déplacez les curseurs : la courbe montre la réponse du neurone.',
    essai: 'Choisir un essai', essais: { faible: 'Courant faible', bref: 'Courant bref', long: 'Courant long', sodium: 'Peu de canaux sodium', potassium: 'Peu de canaux potassium' },
    noms: { courant: 'Force du courant', duree: 'Durée du courant', sodium: 'Canaux sodium actifs', potassium: 'Canaux potassium actifs' },
    unites: { courant: '{v} µA/cm²', duree: '{v} ms', sodium: '{v} %', potassium: '{v} %' },
    constats: {
      repos: 'Sans courant, aucune impulsion ne part.',
      faible: 'Le courant est trop faible ou trop bref : aucune impulsion ne part.',
      bloque: 'Il reste trop peu de canaux sodium actifs : aucune impulsion ne part.',
      une: 'Une seule impulsion part.',
      plusieurs: '{n} impulsions partent, environ une toutes les {i} ms.',
      seul: 'Il reste trop peu de canaux potassium actifs : des impulsions partent même sans courant.',
    },
    sommet: 'Tension la plus haute : {v} mV.', titre: 'Tension électrique du neurone, en millivolts (mV)', envoye: 'Courant envoyé',
    curseur: 'Lire un instant de la courbe',
    lire: 'Touchez ou survolez la courbe pour lire une valeur.', lecture: 'À {t} ms : {v} mV',
  },
  // Une IA d’un seul neurone apprend à reconnaître une mangue mûre.
  entrainer: {
    consigne: 'Choisissez des exemples : l’IA s’entraîne aussitôt à reconnaître une mangue mûre.',
    jeu: 'Choisir les exemples', jeux: { justes: 'Douze exemples justes', deux: 'Deux exemples', faux: 'Douze exemples, dont quatre faux' },
    lancer: 'Entraîner l’IA',
    quand: { avant: 'Avant l’entraînement', une: 'Après 1 correction', plusieurs: 'Après {n} corrections' },
    constat: '{quand}, l’IA répond juste pour {justes} exemples sur {total} et pour {nouvelles} nouvelles mangues sur 100.',
    lecons: {
      justes: 'Personne ne lui a donné la règle : elle l’a presque retrouvée à partir des exemples.',
      deux: 'Avec si peu d’exemples, elle ne retient presque que la couleur.',
      faux: 'Elle apprend aussi les erreurs qu’on lui donne.',
      siens: 'Vos exemples comptent autant que les autres.',
    },
    plan: 'Les exemples et les réponses de l’IA', marques: { mure: 'mûre', verte: 'pas mûre', mienne: 'mangue à essayer' },
    description: '{total} exemples, dont {mures} mangues mûres. Le fond montre la réponse de l’IA pour chaque couleur et chaque souplesse.',
    axes: { dure: 'dure', souple: 'souple', verte: 'verte', orange: 'orange' },
    erreur: 'Erreur de l’IA à chaque correction', curseur: 'Choisir une correction',
    lire: 'Touchez ou survolez la courbe pour revoir une correction.', lecture: 'Correction {n} : erreur de {v}',
    poids: { titre: 'Les trois nombres que l’IA corrige', nombre: 'Nombre', depart: 'Au départ', maintenant: 'Maintenant', couleur: 'Poids de la couleur', souplesse: 'Poids de la souplesse', biais: 'Biais' },
    essai: 'Essayer une autre mangue', montrer: 'Touchez le dessin ou déplacez les curseurs. Puis ajoutez cette mangue aux exemples, avec la réponse de votre choix, juste ou fausse.',
    curseurs: { couleur: 'Couleur, de verte à orange', souplesse: 'Souplesse, de dure à souple' },
    reponse: 'Réponse de l’IA : {r}, à {v} %.', ajouter: { mure: 'Ajouter comme mûre', verte: 'Ajouter comme pas mûre' }, plein: '{n} exemples, c’est le maximum.',
  },
  eeg: {
    consigne: 'Choisissez un enregistrement, puis les ondes à montrer : la courbe change aussitôt.',
    etat: 'Choisir un enregistrement', etats: { fermes: 'Yeux fermés', ouverts: 'Yeux ouverts' },
    filtre: 'Choisir les ondes à montrer', filtres: { toutes: 'Toutes', delta: 'Delta', theta: 'Thêta', alpha: 'Alpha', beta: 'Bêta', gamma: 'Gamma' },
    constats: { toutes: '{etat}, ondes les plus fortes : {nom}, {v} µV.', une: '{nom}, de {a} à {b} Hz : {f} µV yeux fermés, {o} µV yeux ouverts.' },
    titre: 'Tension à l’arrière de la tête, en microvolts (µV)', curseur: 'Lire un instant de la courbe',
    lire: 'Touchez ou survolez la courbe pour lire une valeur.', lecture: 'À {t} s : {v} µV',
    moment: 'Passage montré', passage: 'de {a} à {b} s',
    forces: 'Force des ondes, en microvolts (µV)', bande: '{a} à {b} Hz', deuxPoints: ' : ',
  },
  groupes: {
    titre: 'Volume du cerveau, mesuré par IRM', etude: 'Choisir un groupe d’âge', ages: '{a} à {b} ans', femmes: 'Femmes', hommes: 'Hommes', curseur: 'Choisir un volume',
    phrase: 'Un cerveau de {v} cm³ est plus volumineux que {f} % des cerveaux de femmes et {h} % des cerveaux d’hommes de cette étude.',
    effectif: '{f} femmes et {h} hommes, {pays}', pays: { jeunes: 'Pays-Bas', 'tous-ages': 'États-Unis' },
    etudes: 'D’où viennent ces courbes ?',
    origine: 'De deux études publiques. Chaque personne y a indiqué son sexe, femme ou homme. Le volume compté exclut les ventricules, des cavités remplies de liquide. Les appareils et les âges diffèrent : les volumes d’une étude ne se comparent pas à ceux de l’autre. Les courbes sont lissées, et les pourcentages sont approchés. Chez les plus jeunes, une mesure très éloignée des autres a été écartée.',
  },
  carte: {
    savoirPlus: 'En savoir plus', ia: 'Et dans l’IA ?', sources: 'Sources',
    volume: 'Volume : {v} cm³ dans ce cerveau',
    cellules: '{v} cellules dans cette partie du fragment',
    longueur: 'Longueur totale : {v} mm dans ce neurone',
    mesure: 'Forme réelle, mesurée par IRM. Les limites avec les parties voisines sont calculées par ordinateur.', reconstruit: 'Forme calculée par ordinateur à partir de l’IRM',
    releve: { 'cerveau-lobe': 'Limites calculées à partir de l’IRM d’une autre personne, puis placées dans ce cerveau. Entre les lobes frontal et pariétal, la limite suit le vrai sillon. Ailleurs, elle est approximative.', 'cerveau-artere': 'Artère relevée dans l’IRM d’une autre personne, puis placée dans ce cerveau. Les passages clairs montrent le sens du sang, très ralenti.', cerveau: 'Trajet calculé par ordinateur à partir de l’IRM d’une autre personne, puis placé dans ce cerveau. Le nombre de fibres est choisi pour l’image.', cortex: 'Cellules réelles, vues au microscope électronique. La surface des neurones est reconstruite par ordinateur.', neurone: 'Tracé d’un vrai neurone humain, surface reconstruite par ordinateur', synapse: 'Forme réelle, vue au microscope dans un cortex humain et lissée par ordinateur', 'synapse-fente': 'Place et courbe réelles, vues au microscope. La largeur vient d’une autre étude.', canaux: 'Place réelle des atomes, vue au microscope électronique. La surface est calculée par ordinateur.', 'canaux-filtre': 'Place réelle des atomes, vue au microscope électronique' } as Readonly<Record<string, string>>,
    schematique: { neurone: 'Dessin explicatif : cette partie manque dans le tracé de ce neurone', synapse: 'Dessin explicatif : taille, place et nombre sont choisis pour l’image', canaux: 'Dessin explicatif : les lipides sont simplifiés et moins nombreux qu’en réalité' } as Readonly<Record<string, string>>,
  },
  quiz: {
    vues: 'Choisir la vue', question: 'Question {n} sur {total}',
    progres: 'Bonnes réponses : {n} sur {total}', total: 'Bonnes réponses, toutes les vues : {n} sur {total}',
    juste: 'Bonne réponse.', faux: 'Réponse inexacte. La bonne réponse : « {reponse} ».',
    voir: 'Voir dans la visite', suivante: 'Question suivante', vueSuivante: 'Continuer avec « {vue} »', reprendre: 'Reprendre les questions manquées',
    fini: 'Vous avez répondu juste à toutes les questions.', recommencer: 'Recommencer le quiz', montrer: 'Afficher la réponse',
  },
  reglages: {
    image: 'Affichage', auto: 'Automatique', legere: '3D légère', fine: '3D détaillée', texte: 'Sans 3D',
    mouvement: 'Animations', selonAppareil: 'Selon mon appareil', reduit: 'Réduites',
    source: 'D’où vient cette image ?',
    credits: {
      cerveau: 'Ce cerveau est celui d’une femme de 58 ans. Il a été conservé dans le formol après son décès, puis examiné par IRM (Edlow et al., 2019, CC0). Le logiciel SynthSeg a calculé les limites de chaque partie. Les grands faisceaux de fibres viennent d’une autre personne, en bonne santé. Une IRM de diffusion a relevé la direction des fibres (Snoek et al., 2021, CC0). Nous avons calculé leur trajet, puis nous l’avons placé dans ce cerveau. Ce calcul se trompe parfois, surtout là où des faisceaux se croisent. L’IRM de cette même personne donne la place des lobes. Nous l’avons corrigée en suivant le sillon central de ce cerveau. Les grandes artères viennent d’une troisième personne. Son IRM montre le sang en mouvement (Di Noto et al., 2023, CC0). Nous avons relevé le trajet et l’épaisseur de ses artères, puis nous les avons placées dans ce cerveau. Les artères fines n’apparaissent pas dans cette IRM.',
      cortex: 'Ce fragment vient du cortex temporal d’une personne opérée de l’épilepsie. Il mesure environ 3,5 mm de haut et 0,17 mm d’épaisseur. Le tissu a été photographié au microscope électronique, puis reconstruit en 3D par des équipes de Harvard et de Google : ce sont les données H01 (Shapson-Coe et al., 2024), publiées avec la licence CC BY 4.0. Nous en avons repris la place et la taille de 49 173 cellules, les limites des couches et le tracé de 104 neurones. Nous avons reconstruit la surface de leurs branches.',
      neurone: 'Ce neurone vient du cortex d’une femme adulte. Des chercheurs l’ont tracé à partir d’une tranche de tissu (Molnár et al., 2016), puis le tracé a été publié sur NeuroMorpho.Org sous le numéro 107146, avec la licence CC BY 4.0. Nous avons adouci ce tracé et reconstruit la surface des branches.',
      synapse: 'Cette synapse vient du cortex temporal d’une personne opérée de l’épilepsie. Le tissu a été photographié au microscope électronique, puis reconstruit en 3D par des équipes de Harvard et de Google : ce sont les données H01 (Shapson‑Coe et al., 2024), publiées avec la licence CC BY 4.0. Nous en avons extrait un petit volume et adouci les surfaces. La largeur de la fente, l’espace entre les deux neurones, vient d’une autre étude.',
      canaux: 'Ces trois protéines humaines viennent d’une base de données publique, la Protein Data Bank (CC0) : 6J8E, un canal à sodium (Pan et al., 2019) ; 9O10, un canal à potassium (Mandala et MacKinnon, 2025) ; 7EOS, un récepteur NMDA (Wang et al., 2021). Des chercheurs ont relevé la place de leurs atomes au microscope électronique. Nous avons calculé leur surface.',
    } as Readonly<Record<string, string>>,
    illustrations: {
      cerveau: 'Sont dessinés, et non mesurés : le crâne, les petits vaisseaux et les petites fibres vus de l’intérieur, les signaux et les couleurs.',
      cortex: 'Sont dessinés, et non mesurés : les signaux, leur ordre et les couleurs. Leur ordre suit un schéma établi surtout chez le chat. Les branches sont épaissies pour rester visibles, et seuls 104 neurones ont les leurs. Quand le tracé s’interrompt, le vide est laissé. Sur téléphone, une cellule sur trois est affichée.',
      neurone: 'Sont dessinés, et non mesurés : les épines, la gaine de myéline, les neurones voisins, les signaux et les couleurs. Les branches les plus fines sont épaissies pour rester visibles.',
      synapse: 'Sont dessinés, et non mesurés : les vésicules, les récepteurs, les molécules, les signaux et les couleurs. Les molécules sont fortement grossies. Les mitochondries, qui fournissent l’énergie, ne sont pas représentées.',
      canaux: 'Sont dessinés, et non mesurés : les lipides, les ions, leurs trajets, l’ouverture des canaux et les couleurs. Vus de loin, les ions sont grossis. L’eau n’est pas montrée. Ces trois protéines ne se côtoient pas ainsi dans un neurone : elles sont réunies pour l’image.',
    } as Readonly<Record<string, string>>,
    medical: 'Ce site a une vocation pédagogique. Il ne fournit aucun avis médical.',
  },
  introuvable: { titre: 'Page introuvable', retour: 'Retour à l’accueil' },
};
export type Textes = typeof fr;
