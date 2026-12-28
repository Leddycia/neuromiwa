// Le cadre commun des pages d'information : même en-tête, même chemin et mêmes échelles que la visite, puis le texte et le pied de page.
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import type { Langue } from '@neuromiwa/content/langues';
import { adresse } from './adresses';
import { Contenu, nomsDesBoutons } from './Contenu';
import { Echelles } from './Echelles';
import { EnTeteAccueil } from './EnTeteAccueil';
import { autresLangues, langueConnue } from './langue';
import { PiedDePage } from './LiensInformation';
import { filInformation, type PageInformation } from './navigation';
import { MODE } from './reglages';
import { textesPour } from './textes';
import { NAVIGATION } from './textes/navigation';
import { PAGES } from './textes/pages';

interface Proprietes { readonly params: Promise<{ langue: string }> }
interface Fabrique { readonly generateMetadata: (p: Proprietes) => Promise<Metadata>; readonly Page: (p: Proprietes) => Promise<ReactNode> }

// « suite » ajoute, après le texte, ce que cette page a de propre.
export function pageInformation(page: PageInformation, suite?: (langue: Langue) => ReactNode, datee = true): Fabrique {
  return {
    generateMetadata: async ({ params }) => {
      const langue = langueConnue((await params).langue);
      return { title: NAVIGATION[langue].pages[page], description: PAGES[langue][page].description, alternates: autresLangues(adresse(langue, page)) };
    },
    Page: async ({ params }) => {
      const langue = langueConnue((await params).langue);
      const [nav, textes] = [NAVIGATION[langue], textesPour(langue, MODE)];
      return (
        <div className="infos">
          <EnTeteAccueil langue={langue} textes={textes} nav={nav} chemin={adresse(langue, page)} miettes={filInformation(langue, nav, page)} />
          <Echelles langue={langue} nav={nav} />
          <main>
            <h1>{nav.pages[page]}</h1>
            {page === 'plan' ? null : <Contenu sections={PAGES[langue][page].sections} noms={nomsDesBoutons(textes, nav)} />}
            {suite?.(langue)}
            {datee ? <p className="date">{nav.miseAJour}</p> : null}
          </main>
          <PiedDePage langue={langue} nav={nav} actuelle={page} />
        </div>
      );
    },
  };
}
