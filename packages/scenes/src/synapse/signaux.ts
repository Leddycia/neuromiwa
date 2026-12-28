// Relie le rythme à l'image : l'âge de chaque transmission voyage vers la carte graphique, qui en déduit l'onde, les vésicules et la réponse.
import type { Node, UniformNode } from 'three/webgpu';
import { float, smoothstep, uniform, uv } from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { profil } from '../cerveau/lueur';
import { ARRIVEE_UM } from './lieux';
import { ARRIVEE, creerRythme, JAMAIS, REPONSE, VOIES, type LIEUX } from './rythme';

type Reel = Node<'float'>;
export interface Signaux {
  readonly ages: readonly UniformNode<'float', number>[]; // secondes depuis le départ de chaque voie
  readonly bouton: Reel; // l'impulsion, le long de l'axone
  readonly epine: Reel; // la réponse, de la tête vers la dendrite
  readonly suivre: (instant: number) => void;
  readonly envoyer: (instant: number) => void;
  readonly lieu: (instant: number) => typeof LIEUX[number];
}

export const CHEMIN_MAX_UM = 4; // valeur 1 dans le modèle
const VITESSE_AXONE = ARRIVEE_UM / ARRIVEE; // µm par seconde d'écran
const VITESSE_EPINE = 1.1;
const PORTEE_EPINE = 1.3; // la réponse s'affaiblit en s'éloignant du contact

export function creerSignaux({ vivant }: Pick<Contexte, 'vivant'>, reponse: Reel): Signaux {
  const rythme = creerRythme();
  const ages = Array.from({ length: VOIES }, () => uniform(JAMAIS));
  const chemin = uv().x.mul(CHEMIN_MAX_UM);
  const somme = (calcul: (age: Reel) => Reel): Reel => ages.reduce<Reel>((total, a) => total.add(calcul(a)), float(0)).min(1);
  return {
    ages,
    bouton: somme((a) => profil(chemin.sub(a.mul(VITESSE_AXONE)), 0.16, 0.5)).mul(0.62),
    epine: somme((a) => profil(chemin.sub(a.sub(REPONSE).mul(VITESSE_EPINE)), 0.12, 0.75).mul(smoothstep(REPONSE, REPONSE + 0.5, a))).mul(chemin.div(PORTEE_EPINE).negate().exp()).mul(reponse), // une synapse plus forte donne une réponse plus vive
    suivre: (instant) => {
      rythme.suivre(instant, vivant.value > 0);
      ages.forEach((a, i) => { a.value = rythme.age(i, instant); });
    },
    envoyer: rythme.envoyer,
    lieu: rythme.lieu,
  };
}
