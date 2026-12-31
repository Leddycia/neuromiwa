export const fr = {
  accueil: 'Accueil',
  menu: 'Menu',
  fil: 'Fil d’Ariane',
  explorer: 'Explorer',
  echelles: { cerveau: 'Cerveau', cortex: 'Cortex', neurone: 'Neurone', synapse: 'Synapse', canaux: 'Molécules' } as Readonly<Record<string, string>>,
  niveaux: { cerveau: 'L’organe entier', cortex: 'Six couches de cellules', neurone: 'Une seule cellule', synapse: 'Le contact entre deux cellules', canaux: 'Des protéines, des ions et leurs atomes' } as Readonly<Record<string, string>>,
  informations: 'Informations',
  pages: { quiz: 'Quiz', 'neurone-reglable': 'Régler un neurone', 'entrainer-ia': 'Entraîner une IA', eeg: 'Lire un EEG', aide: 'Aide', projet: 'Projet et méthode', plan: 'Plan du site', 'mentions-legales': 'Mentions légales', confidentialite: 'Confidentialité', cookies: 'Cookies', accessibilite: 'Accessibilité' },
  droits: '© 2026 Angie-Reyna Leddycia Saint-Vil. Tous droits réservés.',
  miseAJour: 'Dernière mise à jour : 29 décembre 2026',
  // « doigt » : écran tactile ; « souris » : ordinateur. Les noms des boutons viennent des boutons.
  guide: {
    titre: 'Guide de prise en main', invitation: 'Première visite ? Suivez le guide', masquer: 'Masquer cette proposition', suivre: 'Suivre le guide',
    rang: 'Étape {n} sur {total}', fait: 'C’est fait', icone: 'Son icône d’information ouvre sa carte.', suivant: 'Suivant', quitter: 'Quitter le guide', terminer: 'Terminer',
    etapes: {
      tourner: { doigt: 'Faites glisser un doigt sur l’image pour tourner autour du modèle.', souris: 'Faites glisser la souris sur l’image, bouton enfoncé, pour tourner autour du modèle.' },
      approcher: { doigt: 'Écartez deux doigts pour vous approcher, rapprochez-les pour reculer.', souris: 'Tournez la molette pour vous approcher ou reculer.' },
      partie: { doigt: 'Touchez une partie du modèle, ou choisissez-la avec « {structures} ».', souris: 'Cliquez sur une partie du modèle, ou choisissez-la avec « {structures} », pour lire sa carte.' },
      comparer: { doigt: 'Touchez « {miroir} » : une image de l’IA apparaît à côté du cerveau. Le même bouton la referme.', souris: 'Cliquez sur « {miroir} » : une image de l’IA apparaît à côté du cerveau. Le même bouton la referme.' },
      explorer: { doigt: 'Passez du cerveau au cortex, au neurone, à la synapse, puis aux molécules, avec ces cinq boutons.', souris: 'Passez du cerveau au cortex, au neurone, à la synapse, puis aux molécules, avec ces cinq boutons.' },
      fin: { doigt: 'Vous connaissez l’essentiel. Pour relire l’aide, ouvrez « {menu} », puis « {aide} ».', souris: 'Vous connaissez l’essentiel. Pour relire l’aide, ouvrez « {menu} », puis « {aide} ».' },
    },
  },
  introuvable: { texte: 'Cette page n’existe pas, ou son adresse a changé. Vérifiez l’adresse, ou reprenez la visite ici.' },
  erreur: { titre: 'Un problème est survenu', texte: 'La page n’a pas pu s’afficher. Réessayez. Si le problème continue, revenez un peu plus tard.', reessayer: 'Réessayer' },
  effacer: { bouton: 'Effacer mes réglages', fait: 'Vos réglages sont effacés de cet appareil.', echec: 'Votre navigateur a refusé. Effacez les données de ce site depuis ses paramètres.' },
};
export type Navigation = typeof fr;
