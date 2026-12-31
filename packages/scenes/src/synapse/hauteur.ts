// À quelle hauteur viser la synapse, en micromètres, selon l'écran. La fente est à zéro.
const HAUTE = 0.1; // un peu plus de bouton que d'épine : la fente est sous le milieu de l'écran
const ETROITE = -0.1; // sur un écran étroit, la fente monte : le texte d'explication s'affiche au-dessus des boutons
const COURTE = 0; // sur un téléphone couché, les boutons montent plus haut : la fente vient au milieu
const ECRAN_COURT = 480; // en pixels, comme dans le style du site : (max-height: 480px)

export function hauteurVisee(aspect: number, hauteur: number): number {
  if (aspect < 1) return ETROITE;
  return hauteur <= ECRAN_COURT ? COURTE : HAUTE;
}
