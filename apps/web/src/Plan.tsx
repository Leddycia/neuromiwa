import type { ReactNode } from 'react';
import { eclairagesPour } from '@neuromiwa/content';
import type { Langue } from '@neuromiwa/content/langues';
import { adresse } from './adresses';
import { cartesDe } from './mondes';
import { ECHELLES, PAGES_DU_MENU } from './navigation';
import { MODE } from './reglages';
import { NAVIGATION } from './textes/navigation';

// Toutes les vues, dans l'ordre où on les découvre. D'abord les pages du menu : sans script, le bouton « Menu » mène ici.
export function Plan({ langue }: { readonly langue: Langue }): ReactNode {
  const nav = NAVIGATION[langue];
  return <>
    <ul className="plan">{PAGES_DU_MENU.map((p) => <li key={p}><a href={adresse(langue, p)}>{nav.pages[p]}</a></li>)}</ul>
    {ECHELLES.map((e) => (
    <section key={e}>
      <h2>{nav.echelles[e]}</h2>
      <p>{nav.niveaux[e]}</p>
      <ul className="plan">{[...eclairagesPour(e, langue, MODE), ...cartesDe(e, langue, MODE)].map((f) => <li key={f.id}><a href={adresse(langue, e, f.id)}>{f.nom}</a></li>)}</ul>
    </section>
  ))}
  </>;
}
