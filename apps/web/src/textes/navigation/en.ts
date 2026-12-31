import type { Navigation } from './fr';

export const en: Navigation = {
  accueil: 'Home',
  menu: 'Menu',
  fil: 'Breadcrumb',
  explorer: 'Explore',
  echelles: { cerveau: 'Brain', cortex: 'Cortex', neurone: 'Neuron', synapse: 'Synapse', canaux: 'Molecules' },
  niveaux: { cerveau: 'The whole organ', cortex: 'Six layers of cells', neurone: 'A single cell', synapse: 'Where two cells meet', canaux: 'Proteins, ions, and their atoms' },
  informations: 'Information',
  pages: { quiz: 'Quiz', 'neurone-reglable': 'Adjust a neuron', 'entrainer-ia': 'Train an AI', eeg: 'Read an EEG', aide: 'Help', projet: 'Project and method', plan: 'Site map', 'mentions-legales': 'Legal notice', confidentialite: 'Privacy', cookies: 'Cookies', accessibilite: 'Accessibility' },
  droits: '© 2026 Angie-Reyna Leddycia Saint-Vil. All rights reserved.',
  miseAJour: 'Last updated: December 29, 2026',
  guide: {
    titre: 'Getting started guide', invitation: 'First visit? Take the guide', masquer: 'Hide this suggestion', suivre: 'Take the guide',
    rang: 'Step {n} of {total}', fait: 'Done', icone: 'Its information icon opens its card.', suivant: 'Next', quitter: 'Leave the guide', terminer: 'Finish',
    etapes: {
      tourner: { doigt: 'Drag one finger across the image to turn around the model.', souris: 'Hold the mouse button and drag across the image to turn around the model.' },
      approcher: { doigt: 'Spread two fingers to move closer, pinch them to move back.', souris: 'Scroll the mouse wheel to move closer or back.' },
      partie: { doigt: 'Tap a part of the model, or pick it from “{structures}”.', souris: 'Click a part of the model, or pick it from “{structures}”, to read its card.' },
      comparer: { doigt: 'Tap “{miroir}”: an image of the AI appears next to the brain. The same button closes it.', souris: 'Click “{miroir}”: an image of the AI appears next to the brain. The same button closes it.' },
      explorer: { doigt: 'Go from the brain to the cortex, to the neuron, to the synapse, then to the molecules, with these five buttons.', souris: 'Go from the brain to the cortex, to the neuron, to the synapse, then to the molecules, with these five buttons.' },
      fin: { doigt: 'You know the essentials. To read the help again, open “{menu}”, then “{aide}”.', souris: 'You know the essentials. To read the help again, open “{menu}”, then “{aide}”.' },
    },
  },
  introuvable: { texte: 'This page does not exist, or its address has changed. Check the address, or pick up the tour from here.' },
  erreur: { titre: 'Something went wrong', texte: 'The page could not be displayed. Please try again. If the problem continues, come back a little later.', reessayer: 'Try again' },
  effacer: { bouton: 'Erase my settings', fait: 'Your settings have been erased from this device.', echec: 'Your browser refused. Clear this site’s data from the browser settings.' },
};
