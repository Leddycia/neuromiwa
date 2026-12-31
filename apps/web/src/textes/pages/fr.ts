import type { Pages } from './type';

const contact = { texte: 'page de contact', lien: 'https://svarl.dev/fr/contact.html' };

export const fr: Pages = {
  quiz: {
    description: 'Quinze questions sur le cerveau et l’IA, trois par vue, avec une explication pour chaque réponse.',
    sections: [{ lignes: ['Trois questions par vue, du cerveau aux molécules. Chaque réponse est expliquée et se retrouve dans la visite. Vos bonnes réponses sont gardées sur cet appareil seulement.'] }],
  },
  aide: {
    description: 'Se déplacer dans la 3D, changer de vue, lire les informations et comparer le cerveau à l’IA.',
    sections: [
      {
        titre: 'Tourner et s’approcher',
        liste: [
          'Au doigt : faites glisser pour tourner, écartez deux doigts pour vous approcher. « {incliner} », dans « {menu} », fait aussi bouger la vue quand vous penchez le téléphone.',
          'À la souris : faites glisser avec le bouton enfoncé pour tourner, utilisez la molette pour vous approcher.',
          'Au clavier : la touche Tab passe d’un bouton à l’autre, Entrée l’active et Échap referme ce qui est ouvert. Sur le cerveau, « {angle} » montre le modèle de face, de côté, de dessus, puis de dessous.',
        ],
      },
      {
        titre: 'Se déplacer à l’intérieur du cerveau',
        liste: [
          'Au doigt : faites glisser un doigt pour regarder autour de vous, écartez deux doigts pour avancer, rapprochez-les pour reculer. Deux doigts qui glissent ensemble vous déplacent de côté, vers le haut ou vers le bas.',
          'À la souris : faites glisser avec le bouton enfoncé pour regarder autour de vous, tournez la molette pour avancer ou reculer. Avec le bouton droit, ou la touche Maj, faites glisser pour aller de côté.',
          'Au clavier : les flèches haut et bas font avancer et reculer, les flèches gauche et droite tournent le regard. Avec la touche Maj, elles vous déplacent de côté, vers le haut ou vers le bas.',
          'Le cortex vous arrête : avancez encore contre lui pour passer à la vue « {cortex} ». Pour revoir le cerveau entier, reculez jusqu’à en sortir, ou choisissez « {sortir} ».',
        ],
      },
      { titre: 'Passer du cerveau aux molécules', lignes: ['Cinq boutons, « {cerveau} », « {cortex} », « {neurone} », « {synapse} » et « {canaux} », accompagnent toute la visite. Sur le cerveau, « {entrer} » vous fait passer à l’intérieur. Vous pouvez aussi zoomer : au plus près, vous plongez vers la vue suivante ; au plus loin, vous remontez.'] },
      { titre: 'Savoir où vous êtes', lignes: ['La barre des cinq vues indique celle où vous êtes. Quand une partie est choisie, le chemin en haut de la page, par exemple « {cerveau} › Hippocampe gauche », ramène à la vue entière. Le logo ramène à l’accueil, et le bouton Retour du navigateur fonctionne aussi.'] },
      { titre: 'Lire les informations', lignes: ['Touchez une partie du modèle, ou choisissez-la par son nom avec « {structures} ». Sur téléphone, son icône d’information ouvre ensuite sa carte.'] },
      { titre: 'Comparer le cerveau à l’IA', lignes: ['« {miroir} » place une image de l’IA à côté du cerveau. Faites glisser la poignée pour voir plus de l’un ou de l’autre. « {fermerMiroir} » ramène au cerveau seul.', 'Dans la vue « {neurone} », « {reglerIA} » ouvre un neurone artificiel. Changez ses entrées et ses poids : le calcul et le résultat suivent aussitôt.'] },
      { titre: 'Tester vos connaissances', lignes: ['Dans « {menu} », « {quiz} » pose trois questions sur chaque vue. Vos bonnes réponses sont comptées et gardées sur cet appareil. « {cookies} », dans le menu et en bas des pages, permet de les effacer.'] },
      { titre: 'Si la 3D est lente ou ne s’affiche pas', lignes: ['Dans « {menu} », choisissez l’affichage « {legere} », ou « {texte} » pour tout lire sans 3D. Vous pouvez y changer la langue et réduire les animations.'] },
    ],
  },
  'neurone-reglable': {
    description: 'Réglez le courant et les canaux d’un neurone, et voyez aussitôt s’il envoie des impulsions, d’après les équations de Hodgkin et Huxley.',
    sections: [
      {
        lignes: [
          'Un neurone répond à un courant électrique : si ce courant est assez fort et dure assez longtemps, une impulsion part.',
          'Sa réponse dépend de ses canaux, des passages dans la membrane qui laissent entrer le sodium ou sortir le potassium.',
        ],
      },
    ],
    suite: [
      {
        titre: 'Ce que change chaque réglage',
        liste: [
          'Force du courant : à partir d’une certaine force, une impulsion part. Un courant plus fort rapproche les impulsions, mais ne les rend presque pas plus hautes.',
          'Durée du courant : un courant bref ne déclenche qu’une impulsion. Un courant long et assez fort en déclenche plusieurs.',
          'Canaux sodium : ils laissent entrer le sodium, et la tension monte. S’il en manque trop, aucune impulsion ne part.',
          'Canaux potassium : ils laissent sortir le potassium, et la tension redescend. S’il en manque trop, des impulsions partent sans courant.',
        ],
      },
      {
        titre: 'Ce que ce calcul représente',
        lignes: [
          'Le calcul suit les équations publiées en 1952 par Hodgkin et Huxley, établies sur l’axone géant du calmar, ici à 6,3 °C. Un neurone humain a d’autres sortes de canaux et fonctionne à environ 37 °C : ses valeurs sont différentes.',
          'La force du courant est donnée en microampères par centimètre carré de membrane (µA/cm²). À 100 %, tous les canaux fonctionnent ; à 50 %, la moitié.',
          'Cette page explique un mécanisme. Elle ne décrit ni une maladie ni l’effet d’un médicament.',
        ],
      },
      { titre: 'Le même calcul en Python', lignes: [['Le site fait ce calcul en TypeScript, le langage de ses pages. Un ', { texte: 'second programme, en Python', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/calculs/neurone/neurone.py' }, ', résout les mêmes équations par une autre méthode. Un essai automatique compare les deux sur 14 réglages : ils donnent le même nombre d’impulsions, aux mêmes instants à moins d’un dixième de milliseconde près.']] },
    ],
  },
  'entrainer-ia': {
    description: 'Donnez des exemples à une IA : son erreur baisse, ses poids changent, et vous voyez ce qu’elle a appris, juste ou faux.',
    sections: [
      {
        lignes: [
          'Cette IA est un seul neurone artificiel. Elle doit dire si une mangue est mûre, d’après sa couleur et sa souplesse.',
          'Personne ne lui donne la règle. Elle part d’exemples, compare ses réponses aux bonnes réponses, puis corrige ses nombres pour se tromper moins.',
        ],
      },
    ],
    suite: [
      {
        titre: 'Ce que montrent les trois essais',
        liste: [
          'Douze exemples justes : l’IA répond juste pour 98 nouvelles mangues sur 100, sans les avoir jamais vues.',
          'Deux exemples : elle répond juste pour ces deux mangues, mais seulement pour 62 nouvelles mangues sur 100. Réussir ses exemples ne suffit pas.',
          'Douze exemples, dont quatre faux : elle ne répond juste que pour 59 nouvelles mangues sur 100. Une IA dépend des exemples qu’on lui donne.',
        ],
      },
      {
        titre: 'Ce que fait une correction',
        liste: [
          'Répondre : l’IA multiplie la couleur et la souplesse par leurs poids, puis ajoute un nombre fixe, le biais. Une formule change cette somme en un pourcentage : au-dessus de 50 %, elle répond « mûre ».',
          'Comparer : pour chaque exemple, elle calcule l’écart entre sa réponse et la bonne réponse. L’erreur résume tous ces écarts en un seul nombre.',
          'Corriger : elle change un peu chaque nombre, dans le sens qui réduit l’erreur. Elle recommence ensuite, jusqu’à 200 corrections.',
        ],
      },
      {
        titre: 'Dans une grande IA et dans le cerveau',
        lignes: [
          'Une grande IA réunit beaucoup de neurones artificiels, rangés en couches. Le même principe corrige tous leurs poids : l’écart est calculé à la sortie, puis transmis de couche en couche jusqu’à l’entrée. Ce calcul s’appelle la rétropropagation.',
          'Dans le cerveau aussi, apprendre modifie la force de certaines connexions. Le cerveau fait‑il un calcul semblable ? On en débat encore.',
        ],
      },
      {
        titre: 'Ce que ce calcul représente',
        lignes: [
          'Les mangues et la règle sont inventées pour cet essai. La couleur et la souplesse vont de 0 à 1. Une mangue est mûre quand sa couleur, plus deux fois sa souplesse, dépasse 1,5.',
          'Un seul neurone ne peut séparer les deux groupes que par une ligne droite. Il en faut plusieurs pour suivre une limite courbe.',
          'D’habitude, les poids de départ sont tirés au hasard. Ici, ils sont toujours les mêmes, pour que chaque essai se répète.',
          'Le pourcentage dit à quel point l’IA penche pour sa réponse. Il ne garantit pas que cette réponse est juste.',
        ],
      },
      { titre: 'Le même calcul en Python', lignes: [['Le site fait ce calcul en TypeScript, le langage de ses pages. Un ', { texte: 'second programme, en Python', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/calculs/apprentissage/apprentissage.py' }, ', le refait de son côté. Un essai automatique compare les deux : ils donnent les mêmes poids, les mêmes erreurs et le même nombre de réponses justes.']] },
    ],
  },
  eeg: {
    description: 'Regardez un véritable EEG, yeux fermés puis yeux ouverts, et séparez ses ondes lentes et rapides.',
    sections: [
      {
        lignes: [
          'Un EEG, ou électroencéphalogramme, mesure la tension électrique du cerveau avec des capteurs posés sur la tête.',
          'Cet enregistrement est réel. Il vient d’une personne de 24 ans, assise au repos, yeux fermés puis yeux ouverts.',
        ],
      },
    ],
    suite: [
      {
        titre: 'Ce que montre cet EEG',
        lignes: [
          'Un EEG mélange des ondes lentes et des ondes rapides. Leur nombre par seconde se compte en hertz (Hz) : à 10 Hz, il y a 10 ondes par seconde. On les range en cinq bandes, de delta, les plus lentes, à gamma, les plus rapides.',
          'Les ondes alpha changent le plus. Chez cette personne, elles sont environ 5 fois plus fortes yeux fermés (14,5 µV) que yeux ouverts (2,8 µV). Une étude de 28 étudiants trouve aussi des ondes alpha plus faibles quand les yeux sont ouverts.',
          'La même étude trouve aussi des ondes delta et thêta plus faibles yeux ouverts. Ici, c’est l’inverse. Les clignements et les mouvements des yeux, que nous n’avons pas retirés, peuvent ajouter des ondes lentes.',
        ],
      },
      {
        titre: 'Comment lire la courbe',
        liste: [
          'La courbe montre 4 secondes à la fois. Un microvolt (µV) est un millionième de volt.',
          'L’échelle est la même pour toutes les ondes : une courbe presque plate montre des ondes très faibles.',
          'La force d’une bande est calculée sur 64 secondes. C’est sa valeur efficace, une sorte de hauteur moyenne des ondes.',
          'Yeux fermés, un grand pic apparaît vers la 49e seconde. Il peut venir d’un mouvement. Nous l’avons laissé.',
        ],
      },
      {
        titre: 'Ce qu’un EEG ne dit pas',
        liste: [
          'Un EEG capte surtout les courants électriques des synapses, additionnés sur un grand nombre de neurones. Il ne montre pas un neurone seul et ne lit pas les pensées.',
          'Les muscles de la tête produisent aussi un signal. Au-dessus de 20 Hz, il peut dépasser celui du cerveau : les ondes gamma et une partie des ondes bêta sont à lire avec prudence.',
          'Cette page montre une seule personne et un seul capteur. Elle ne permet pas de poser un diagnostic.',
        ],
      },
      {
        titre: 'D’où vient cet EEG',
        lignes: [
          'Il vient d’une étude menée à Dortmund, en Allemagne, qui a publié l’EEG de 608 adultes sous licence CC0, libre d’usage. Nous avons pris la première personne de la liste qui a entre 20 et 35 ans et un enregistrement sans coupure, avant d’avoir vu son EEG.',
          'Le capteur montré, Oz, est à l’arrière de la tête. Sa tension est mesurée par rapport à un autre capteur, FCz, placé plus en avant. L’extrait commence à la 60e seconde de chaque enregistrement. Nous avons retiré les variations très lentes et réduit le nombre de mesures par seconde de 1 000 à 128.',
        ],
      },
      { titre: 'Le même calcul en Python', lignes: [['Le site sépare les ondes avec une transformée de Fourier, un calcul qui décompose un signal en ondes simples. Un ', { texte: 'second programme, en Python', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/calculs/eeg/eeg.py' }, ', prépare l’extrait et refait ce calcul. Un essai automatique compare les deux : pour chaque bande, l’écart est inférieur à un millième de microvolt.']] },
    ],
  },
  projet: {
    description: 'Pourquoi Neuromiwa existe, comment le site est fait, d’où viennent ses données, quelles sont ses limites et toutes ses sources.',
    sections: [
      {
        lignes: [
          'Qu’est-ce que le cerveau et l’intelligence artificielle (IA) partagent vraiment ? Neuromiwa part de cette question. Le site montre un cerveau humain, du cerveau entier jusqu’aux atomes, et compare plusieurs étapes à ce qui leur correspond dans une IA.',
          'Chaque comparaison donne un verdict, par exemple « Probablement le même principe » ou « Ressemblance trompeuse », et cite ses sources.',
        ],
      },
      {
        titre: 'Qui fait Neuromiwa',
        lignes: [
          ['Neuromiwa est un projet personnel d’Angie-Reyna Leddycia Saint-Vil, né de ses recherches et de ses débuts vers la neurotechnologie. Il rejoint deux axes de ', { texte: 'son portfolio', lien: 'https://svarl.dev/fr/index.html' }, ' : modéliser l’activité neuronale et étudier la perception en environnement immersif.'],
          'Angie-Reyna Leddycia Saint-Vil définit le projet, choisit les données et décide de ce qui est publié.',
          ['Pour poser une question ou signaler une erreur, utilisez la ', contact, '.'],
        ],
      },
      {
        titre: 'Comment une vue est faite',
        liste: [
          'Choisir les données : elles sont publiques, leur licence permet de les utiliser (CC0 ou CC BY), et leur origine est notée.',
          'Préparer le modèle : des programmes en Python et le logiciel Blender en font un modèle 3D assez léger pour un téléphone.',
          'Animer : le site affiche ce modèle avec Three.js, un outil de 3D pour le web. Les impulsions du neurone suivent les équations publiées par Hodgkin et Huxley en 1952.',
          'Expliquer : chaque carte existe en français, en créole haïtien et en anglais, et cite ses sources.',
          'Contrôler : des essais automatiques vérifient les calculs, les textes et l’affichage. Les calculs du neurone à régler et de l’EEG existent aussi en Python, et les deux versions sont comparées.',
        ],
      },
      {
        titre: 'Ce qui est fait pour le projet, ce qui vient d’ailleurs',
        liste: [
          'Fait pour Neuromiwa : les scènes 3D, le programme qui calcule l’activité du neurone, les comparaisons, les textes et le site.',
          'Logiciels venus d’ailleurs : Next.js, React, Three.js, meshoptimizer et Zod pour le site ; Blender, Python et SynthSeg pour préparer les modèles.',
          'Données venues d’ailleurs : celles de la liste suivante.',
        ],
      },
      {
        titre: 'D’où viennent les données',
        liste: [
          'Cerveau : IRM du cerveau d’une femme de 58 ans, conservé après sa mort (Edlow et al., 2019).',
          'Faisceaux de fibres et lobes : IRM d’une autre personne, en bonne santé (Snoek et al., 2021).',
          'Grandes artères : IRM d’une troisième personne (Di Noto et al., 2023).',
          'Cortex et synapse : fragment du cortex d’une personne opérée de l’épilepsie, photographié au microscope électronique (Shapson-Coe et al., 2024).',
          'Neurone : cellule du cortex d’une femme adulte, tracée à partir d’une tranche de tissu (Molnár et al., 2016).',
          'Molécules : trois protéines humaines de la Protein Data Bank, une base de données publique (Pan et al., 2019 ; Mandala et MacKinnon, 2025 ; Wang et al., 2021).',
          'Graphique des femmes et des hommes : volumes du cerveau tirés de deux études, AOMIC ID1000 (Snoek et al., 2021) et Dallas Lifespan Brain Study (Park et al., 2025).',
          'EEG : activité électrique du cerveau d’une autre personne, en bonne santé, au repos (Getzmann et al., 2024).',
          'Tête de l’introduction : corps en 3D du logiciel libre MakeHuman, retravaillé pour le site.',
          ['Le détail de chaque fichier et de sa licence est dans la ', { texte: 'liste des crédits', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/CREDITS.md' }, '.'],
        ],
      },
      {
        titre: 'Ce qui a été vérifié',
        liste: [
          'Le calcul du neurone : dans l’axone géant du calmar, la longue fibre étudiée en 1952, notre programme trouve une impulsion à 18,7 mètres par seconde. Hodgkin et Huxley avaient calculé 18,8.',
          'Les comparaisons : le site ne peut pas être publié s’il manque un verdict ou une source à l’une d’elles.',
          'La fluidité : sur un téléphone Galaxy A16, chaque vue affiche en moyenne au moins 42 images par seconde (mesures du 29 décembre 2026, avant l’ajout des lobes et du repère « Vous êtes ici »). Quand ce téléphone est très chaud, la synapse passe sous 30.',
        ],
      },
      {
        titre: 'Les limites',
        liste: [
          'Les vues ne viennent pas toutes de la même personne. Ce n’est pas un seul cerveau suivi du début à la fin.',
          'Les équations du neurone viennent du calmar, pas de l’être humain. Le nombre de signaux qui déclenche une impulsion est choisi pour la démonstration.',
          'Le trajet des fibres est calculé. Il est parfois faux, surtout là où les faisceaux se croisent.',
          'Les limites des lobes sont approximatives, sauf entre le lobe frontal et le lobe pariétal.',
          'Les signaux, les ions, les vésicules et les couleurs sont dessinés, pas mesurés. Chaque vue précise ce qui est dessiné.',
          'La plupart des sources ont été lues par leur résumé, quelques-unes par extraits, aucune en entier.',
        ],
      },
      { titre: 'Voir le code', lignes: [['Le code est public : il se consulte sur ', { texte: 'GitHub', lien: 'https://github.com/Leddycia/neuromiwa' }, ', mais sa réutilisation demande une autorisation écrite.']] },
    ],
    sources: { titre: 'Toutes les sources', phrase: 'Les articles, livres et cours consultés pour préparer le site, classés par sujet.', themes: { cerveau: 'Le cerveau', ia: 'L’IA', pont: 'Le cerveau comparé à l’IA' } },
  },
  plan: { description: 'Toutes les pages de Neuromiwa, du cerveau entier aux atomes.' },
  'mentions-legales': {
    description: 'Qui publie Neuromiwa, qui l’héberge et ce que vous pouvez faire de son contenu.',
    sections: [
      { titre: 'Éditeur', lignes: ['Neuromiwa est un projet personnel, conçu et publié par Angie-Reyna Leddycia Saint-Vil, responsable de la publication.'] },
      { titre: 'Hébergeur', lignes: [['Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis. Site : ', { texte: 'vercel.com', lien: 'https://vercel.com/' }, '.']] },
      {
        titre: 'Droits d’auteur',
        lignes: [
          ['Vous pouvez visiter le site et partager ses adresses librement. Toute autre utilisation des textes, des images, des modèles 3D ou du code demande une autorisation écrite : voir la ', { texte: 'licence', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/LICENSE' }, '.'],
          ['Les données scientifiques et les logiciels venus d’ailleurs gardent leur propre licence : voir la ', { texte: 'liste des crédits', lien: 'https://github.com/Leddycia/neuromiwa/blob/main/CREDITS.md' }, '.'],
        ],
      },
      { titre: 'Information médicale', lignes: ['Ce site a une vocation pédagogique. Il ne fournit aucun avis médical et ne remplace pas une consultation. Pour toute question de santé, adressez-vous à un professionnel.'] },
      { titre: 'Contact', lignes: [['Pour poser une question, signaler une erreur ou demander une autorisation, utilisez la ', contact, '.']] },
    ],
  },
  confidentialite: {
    description: 'Les données que Neuromiwa ne demande pas, celles que reçoit l’hébergeur et vos droits.',
    sections: [
      { lignes: ['Neuromiwa ne vous demande aucune donnée personnelle : ni compte, ni formulaire, ni publicité, ni mesure d’audience.'] },
      { titre: 'Responsable', lignes: ['Angie-Reyna Leddycia Saint-Vil, qui publie le site.'] },
      {
        titre: 'Ce que reçoit l’hébergeur',
        lignes: [
          'Pour afficher une page, votre navigateur envoie à Vercel, l’hébergeur, votre adresse IP et des informations techniques, comme le type d’appareil. Elles servent à livrer les pages et à protéger le service. Ce traitement repose sur l’intérêt légitime à faire fonctionner le site en sécurité.',
          ['Vercel fixe la durée de conservation de ces informations, qui peuvent être traitées aux États-Unis. L’entreprise déclare respecter le cadre de protection des données entre l’Union européenne et les États-Unis. Le détail se trouve dans ', { texte: 'sa politique de confidentialité', lien: 'https://vercel.com/legal/privacy-policy' }, '.'],
        ],
      },
      {
        titre: 'Ce qui reste sur votre appareil',
        lignes: [
          'Vos réglages et vos bonnes réponses au quiz restent dans votre navigateur et ne nous sont jamais envoyés. La page « {cookies} », en bas de cette page, les décrit et permet de les effacer.',
          'Sur téléphone, si vous activez l’inclinaison, les mouvements de l’appareil servent uniquement à orienter la vue. Ils ne sont ni enregistrés ni envoyés.',
        ],
      },
      { titre: 'Liens vers d’autres sites', lignes: ['Les sources scientifiques s’ouvrent sur d’autres sites, qui appliquent leurs propres règles.'] },
      {
        titre: 'Vos droits',
        lignes: [
          ['Vous pouvez demander à consulter, corriger ou effacer des données qui vous concernent, à en limiter l’usage ou à vous y opposer, par la ', contact, '.'],
          ['Vous pouvez aussi adresser une réclamation à l’autorité de protection des données de votre pays. En France, il s’agit de la ', { texte: 'CNIL', lien: 'https://www.cnil.fr/fr/plaintes' }, '.'],
        ],
      },
    ],
  },
  cookies: {
    description: 'Neuromiwa n’utilise aucun cookie. Voici ce que votre navigateur garde, et comment l’effacer.',
    sections: [
      { lignes: ['Neuromiwa n’utilise aucun cookie. Votre navigateur garde seulement vos réglages et vos bonnes réponses au quiz, dans son stockage local.'] },
      {
        titre: 'Ce qui est gardé',
        liste: [
          'neuromiwa.preferences : l’affichage et les animations choisis, l’inclinaison du téléphone, vos bonnes réponses au quiz, et si vous avez déjà vu l’introduction et le guide.',
          'neuromiwa.langue : la langue choisie dans le menu.',
        ],
      },
      { titre: 'Pendant combien de temps', lignes: ['Jusqu’à ce que vous les effaciez, ici ou dans votre navigateur. Certains navigateurs les effacent d’eux-mêmes après une période sans visite.'] },
      {
        titre: 'Pourquoi aucun bandeau ne s’affiche',
        lignes: [['Ces informations servent uniquement à afficher le site comme vous l’avez demandé et à retrouver votre progression dans le quiz. Ils ne permettent ni de vous identifier ni de vous suivre. D’après les ', { texte: 'règles de la CNIL', lien: 'https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/faq' }, ', cet usage ne demande pas de consentement.']],
      },
      { titre: 'Effacer vos réglages', lignes: ['Le site reprend alors ses réglages de départ, et le quiz repart de zéro. L’introduction et le guide vous seront proposés de nouveau.'] },
    ],
  },
  accessibilite: {
    description: 'Ce que Neuromiwa met en place pour être visité par tout le monde, et ses limites.',
    sections: [
      {
        titre: 'Ce qui est en place',
        liste: [
          'Tous les textes se lisent sans 3D, avec l’affichage « {texte} » des réglages.',
          'Tous les boutons, les listes et les réglages s’utilisent au clavier.',
          'Les animations se réduisent dans les réglages. Le site suit aussi le choix fait sur votre appareil.',
          'Des contrôles automatiques vérifient les contrastes, les noms des boutons et la structure des principales pages, d’après les règles WCAG 2.2, niveau AA.',
        ],
      },
      { titre: 'Ce qui reste limité', lignes: ['Tourner autour du modèle et zoomer demandent une souris ou un écran tactile. Au clavier, un bouton change l’angle de vue du cerveau, mais pas celui des autres vues.', 'La scène 3D n’est pas décrite aux lecteurs d’écran : les mêmes informations se trouvent dans la liste « {structures} ». Les contrôles automatiques ne remplacent pas un audit complet, qui n’a pas été réalisé.'] },
      { titre: 'Signaler une difficulté', lignes: [['Quelque chose vous bloque ? Dites-le par la ', contact, ', en précisant la page et votre appareil.']] },
    ],
  },
};
