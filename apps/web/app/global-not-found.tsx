import type { ReactNode } from 'react';
import { LANGUES } from '@neuromiwa/content/langues';
import '@neuromiwa/ui/styles.css';
import './site.css';
import { adresse } from '../src/adresses';
import { LANGUE_SECOURS, SCRIPT_INTROUVABLE } from '../src/detection';
import { TEXTES } from '../src/textes';

export const metadata = { title: '404 | Neuromiwa', icons: { icon: '/icone.svg', apple: '/icone-180.png' }, robots: { index: false } };

export default function Introuvable(): ReactNode {
  return (
    // Les trois langues sont dans la page, une seule se voit : celle que le script écrit ici.
    <html lang={LANGUE_SECOURS} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: SCRIPT_INTROUVABLE }} /></head>
      <body>
        <div className="accueil introuvable">
          <div className="voile" />
          <header className="entete"><a className="marque" href="/"><img src="/logo.svg" alt="Neuromiwa" width={158} height={26} /></a></header>
          <main>
            <p className="code">404</p>
            {LANGUES.map((l) => (
              <div key={l} lang={l} className="selon-langue">
                <h1>{TEXTES[l].introuvable.titre}</h1>
                <div className="rang">
                  <a className="bouton principal" href={adresse(l)}>{TEXTES[l].introuvable.retour}</a>
                  <a className="bouton" href={adresse(l, 'cerveau')}>{TEXTES[l].accueil.commencer}</a>
                </div>
              </div>
            ))}
          </main>
        </div>
      </body>
    </html>
  );
}
