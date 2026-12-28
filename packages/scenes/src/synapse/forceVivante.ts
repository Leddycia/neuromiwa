// Porte la force choisie jusqu'à la carte graphique : d'un réglage à l'autre, tout glisse doucement.
import { uniform } from 'three/tsl';
import type { UniformNode } from 'three/webgpu';
import type { Contexte } from '@neuromiwa/engine';
import { approcher, DEPART, REGLAGES, type Force, type Reglage } from './force';

export type ForceVivante = { readonly [cle in keyof Reglage]: UniformNode<'float', number> } & {
  readonly regler: (force: Force) => void;
  readonly suivre: (instant: number) => void;
};

export function creerForce({ vivant }: Pick<Contexte, 'vivant'>): ForceVivante {
  const depart = REGLAGES[DEPART];
  const valeurs = { recepteurs: uniform(depart.recepteurs), reponse: uniform(depart.reponse), poids: uniform(depart.poids) };
  let cible = depart;
  let avant: number | null = null; // rien n'a encore été affiché : le premier réglage est déjà en place
  return {
    ...valeurs,
    regler: (force) => { cible = REGLAGES[force]; },
    suivre: (instant) => {
      const duree = avant === null || vivant.value === 0 ? Infinity : Math.abs(instant - avant);
      avant = instant;
      for (const cle of ['recepteurs', 'reponse', 'poids'] as const) valeurs[cle].value = approcher(valeurs[cle].value, cible[cle], duree);
    },
  };
}
