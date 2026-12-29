// Les images de la version sans 3D suivent la règle des fichiers 3D : une connexion coupée en route, et l'image est redemandée.
import { avecReprise } from '@neuromiwa/engine/reprise';
import { useEffect, type RefObject } from 'react';

export const ETROIT = '(max-aspect-ratio: 4/5)';

// Reçoit une image avant de la montrer.
export function recevoir(adresse: string): Promise<void> {
  return avecReprise(() => {
    const image = new window.Image();
    image.src = adresse;
    return image.decode();
  });
}

// Le navigateur ne redemande jamais une image de fond coupée en route. Une fois reçue, elle est donc posée de nouveau, sous une adresse qu'il n'a pas vue échouer.
export function useFond(interieur: RefObject<HTMLElement | null>, scene: string, actif: boolean): void {
  useEffect(() => {
    const page = interieur.current?.closest<HTMLElement>('.visite');
    if (!actif || !page) return;
    const format = matchMedia(ETROIT);
    let voulue = '';
    const retirer = (): void => { voulue = ''; page.style.backgroundImage = ''; };
    const poser = (): void => {
      retirer();
      const adresse = /url\("([^"]+)"\)/.exec(getComputedStyle(page).backgroundImage)?.[1] ?? '';
      if (!adresse) return;
      voulue = adresse;
      recevoir(adresse).then(() => { if (voulue === adresse) page.style.backgroundImage = `url("${adresse}#recue")`; }, () => { /* hors ligne : la couleur du fond reste, et la page se lit */ });
    };
    poser();
    format.addEventListener('change', poser); // téléphone tourné : l'image a un autre format
    return () => { format.removeEventListener('change', poser); retirer(); };
  }, [actif, interieur, scene]);
}
