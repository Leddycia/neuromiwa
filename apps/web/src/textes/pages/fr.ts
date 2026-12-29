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
      { titre: 'Passer du cerveau aux molécules', lignes: ['Cinq boutons, « {cerveau} », « {cortex} », « {neurone} », « {synapse} » et « {canaux} », accompagnent toute la visite. Sur le cerveau, « {entrer} » vous fait passer à l’intérieur. Vous pouvez aussi zoomer : au plus près, vous plongez vers la vue suivante ; au plus loin, vous remontez.'] },
      { titre: 'Savoir où vous êtes', lignes: ['La barre des cinq vues indique celle où vous êtes. Quand une partie est choisie, le chemin en haut de la page, par exemple « {cerveau} › Hippocampe gauche », ramène à la vue entière. Le logo ramène à l’accueil, et le bouton Retour du navigateur fonctionne aussi.'] },
      { titre: 'Lire les informations', lignes: ['Touchez une partie du modèle, ou choisissez-la par son nom avec « {structures} ». Sur téléphone, son icône d’information ouvre ensuite sa carte.'] },
      { titre: 'Comparer le cerveau à l’IA', lignes: ['« {miroir} » place une image de l’IA à côté du cerveau. Faites glisser la poignée pour voir plus de l’un ou de l’autre. « {fermerMiroir} » ramène au cerveau seul.', 'Dans la vue « {neurone} », « {reglerIA} » ouvre un neurone artificiel. Changez ses entrées et ses poids : le calcul et le résultat suivent aussitôt.'] },
      { titre: 'Tester vos connaissances', lignes: ['Dans « {menu} », « {quiz} » pose trois questions sur chaque vue. Vos bonnes réponses sont comptées et gardées sur cet appareil. « {cookies} », dans le menu et en bas des pages, permet de les effacer.'] },
      { titre: 'Si la 3D est lente ou ne s’affiche pas', lignes: ['Dans « {menu} », choisissez l’affichage « {legere} », ou « {texte} » pour tout lire sans 3D. Vous pouvez y changer la langue et réduire les animations.'] },
    ],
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
