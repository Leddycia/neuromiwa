import type { MouseEvent } from 'react';

// Un vrai lien, suivi sans recharger la page. Ouvrir dans un nouvel onglet marche toujours.
export const suivreIci = (faire: () => void) => (e: MouseEvent): void => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  faire();
};
