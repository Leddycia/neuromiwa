import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@neuromiwa/ui/styles.css';
import '../site.css';
import { adresse } from '../../src/adresses';
import { LANGUE_SECOURS, SCRIPT_DEPART } from '../../src/detection';
import { consigne } from '../../src/indexation';
import { partage } from '../../src/partage';
import { ADRESSE, PUBLIQUE } from '../../src/reglages';

export const metadata: Metadata = {
  metadataBase: ADRESSE, title: 'Neuromiwa', description: 'A 3D visit inside the human brain. Une visite en 3D dans le cerveau humain.', ...partage(LANGUE_SECOURS, 'Neuromiwa'),
  robots: consigne(PUBLIQUE),
};
export const viewport: Viewport = { themeColor: '#1a0709', viewportFit: 'cover' };

export default function MiseEnPageRacine({ children }: { readonly children: ReactNode }): ReactNode {
  return (
    <html lang={LANGUE_SECOURS}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_DEPART }} />
        <noscript><meta httpEquiv="refresh" content={`0;url=${adresse(LANGUE_SECOURS)}`} /></noscript>
      </head>
      <body>{children}</body>
    </html>
  );
}
