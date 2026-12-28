import type { ReactNode } from 'react';
import { eclairagesPour } from '@neuromiwa/content';
import type { Langue } from '@neuromiwa/content/langues';
import { adresse } from './adresses';
import { cartesDe } from './mondes';
import { ECHELLES } from './navigation';
import { MODE } from './reglages';
import { NAVIGATION } from './textes/navigation';

// Toutes les vues, dans l'ordre où on les découvre. L'aide et les autres pages sont déjà en haut et en bas de celle-ci.
export function Plan({ langue }: { readonly langue: Langue }): ReactNode {
  const nav = NAVIGATION[langue];
  return ECHELLES.map((e) => (
    <section key={e}>
      <h2>{nav.echelles[e]}</h2>
      <p>{nav.niveaux[e]}</p>
      <ul className="plan">{[...eclairagesPour(e, langue, MODE), ...cartesDe(e, langue, MODE)].map((f) => <li key={f.id}><a href={adresse(langue, e, f.id)}>{f.nom}</a></li>)}</ul>
    </section>
  ));
}
