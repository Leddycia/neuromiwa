import type { ReactNode } from 'react';
import { LANGUES } from '@neuromiwa/content/langues';
import '@neuromiwa/ui/styles.css';
import './site.css';
import { adresse } from '../src/adresses';
import { LANGUE_SECOURS, SCRIPT_INTROUVABLE } from '../src/detection';
import { TEXTES } from '../src/textes';
import { NAVIGATION } from '../src/textes/navigation';
import { TitreSelonLangue } from '../src/TitreSelonLangue';

const TITRES = { fr: `${TEXTES.fr.introuvable.titre} | Neuromiwa`, ht: `${TEXTES.ht.introuvable.titre} | Neuromiwa`, en: `${TEXTES.en.introuvable.titre} | Neuromiwa` };
export const metadata = { icons: { icon: '/icone.svg', apple: '/icone-180.png' }, robots: { index: false } };

export default function Introuvable(): ReactNode {
  return (
    // Les trois langues sont dans la page, une seule se voit : celle que le script écrit ici.
    <html lang={LANGUE_SECOURS} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: SCRIPT_INTROUVABLE }} /></head>
      <body>
        <TitreSelonLangue titres={TITRES} secours={LANGUE_SECOURS} />
        <div className="accueil introuvable">
          <div className="voile" />
          <header className="entete"><img className="marque" src="/logo.svg" alt="Neuromiwa" width={158} height={26} /></header>
          <main>
            {LANGUES.map((l) => (
              <div key={l} lang={l} className="selon-langue">
                <h1>{TEXTES[l].introuvable.titre}</h1>
                <p>{NAVIGATION[l].introuvable.texte}</p>
                <div className="rang">
                  <a className="bouton principal" href={adresse(l)}>{TEXTES[l].introuvable.retour}</a>
                  <a className="bouton" href={adresse(l, 'cerveau')}>{TEXTES[l].accueil.commencer}</a>
                  <a className="bouton" href={adresse(l, 'cortex')}>{TEXTES[l].passages['cerveau-cortex']}</a>
                  <a className="bouton" href={adresse(l, 'neurone')}>{TEXTES[l].passages['cerveau-neurone']}</a>
                  <a className="bouton" href={adresse(l, 'synapse')}>{TEXTES[l].passages['neurone-synapse']}</a>
                  <a className="bouton" href={adresse(l, 'plan')}>{NAVIGATION[l].pages.plan}</a>
                </div>
              </div>
            ))}
          </main>
        </div>
      </body>
    </html>
  );
}
