import type { ReactNode } from 'react';
import type { Miette } from './navigation';
import { suivreIci } from './suivreIci';

interface Proprietes { readonly nom: string; readonly miettes: readonly Miette[]; readonly surMonter?: (() => void) | undefined } // surMonter : revenir à la vue du dessus sans recharger la page

// Le chemin depuis l'accueil. La dernière étape est la page où l'on est : ce n'est pas un lien.
export function FilAriane({ nom, miettes, surMonter }: Proprietes): ReactNode {
  return (
    <nav className="fil" aria-label={nom}>
      <ol>
        {miettes.map((m, i) => (
          <li key={m.adresse ?? m.nom}>
            {m.adresse ? <a href={m.adresse} onClick={i > 0 && surMonter ? suivreIci(surMonter) : undefined}>{m.nom}</a> : <span aria-current="page">{m.nom}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
