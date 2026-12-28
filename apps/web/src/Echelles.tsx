import type { ReactNode } from 'react';
import type { Langue } from '@neuromiwa/content/langues';
import { adresse } from './adresses';
import { ECHELLES } from './navigation';
import { suivreIci } from './suivreIci';
import type { Navigation } from './textes/navigation';

interface Proprietes { readonly langue: Langue; readonly nav: Navigation; readonly actuelle?: string; readonly surChoisir?: (scene: string) => void }

// Cerveau, neurone, synapse, molécules : toujours au même endroit, pour passer de l'un à l'autre en un geste. L'échelle affichée n'est pas un lien.
export function Echelles({ langue, nav, actuelle, surChoisir }: Proprietes): ReactNode {
  return (
    <nav className="echelles" aria-label={nav.explorer}>
      <ul>
        {ECHELLES.map((e) => (
          <li key={e}>
            {e === actuelle ? <span aria-current="true">{nav.echelles[e]}</span> : <a href={adresse(langue, e)} onClick={surChoisir ? suivreIci(() => { surChoisir(e); }) : undefined}>{nav.echelles[e]}</a>}
          </li>
        ))}
      </ul>
    </nav>
  );
}
