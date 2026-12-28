'use client';
import type { ReactNode } from 'react';
import type { Langue } from '@neuromiwa/content';
import { FORCES, REGLAGES, type Force } from '@neuromiwa/scenes/force';
import { Crans } from '@neuromiwa/ui';
import { nombre } from './nombre';
import type { Textes } from './textes';

interface Proprietes { readonly langue: Langue; readonly textes: Textes['force']; readonly force: Force; readonly miroir: boolean; readonly surChanger: (force: Force) => void }

// Miroir ouvert, le même geste règle aussi le poids : on le dit, sans jamais écrire que l'un égale l'autre.
export function ReglageForce({ langue, textes, force, miroir, surChanger }: Proprietes): ReactNode {
  return (
    <Crans nom="force" legende={textes.titre} court={textes.court} valeur={force} surChanger={surChanger}
      options={FORCES.map((f) => ({ valeur: f, texte: textes.noms[f] }))}
      note={miroir ? textes.poids.replace('{v}', nombre(langue, REGLAGES[force].poids, 1)) : undefined} />
  );
}
