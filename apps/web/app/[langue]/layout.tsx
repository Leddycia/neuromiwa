import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { LANGUES } from '@neuromiwa/content/langues';
import '@neuromiwa/ui/styles.css';
import '../site.css';
import { consigne } from '../../src/indexation';
import { langueConnue } from '../../src/langue';
import { partage } from '../../src/partage';
import { ADRESSE, MODE, PUBLIQUE } from '../../src/reglages';
import { textesPour } from '../../src/textes';

interface Proprietes { readonly children: ReactNode; readonly params: Promise<{ langue: string }> }

export const dynamicParams = false;
export const generateStaticParams = (): { langue: string }[] => LANGUES.map((langue) => ({ langue }));
export const viewport: Viewport = { themeColor: '#1a0709', viewportFit: 'cover' };

export async function generateMetadata({ params }: Proprietes): Promise<Metadata> {
  const langue = langueConnue((await params).langue);
  const { accueil } = textesPour(langue, MODE);
  return {
    metadataBase: ADRESSE, title: { default: accueil.onglet, template: '%s | Neuromiwa' }, description: accueil.description, ...partage(langue, accueil.titre),
    robots: consigne(PUBLIQUE),
  };
}

export default async function MiseEnPage({ children, params }: Proprietes): Promise<ReactNode> {
  return <html lang={langueConnue((await params).langue)}><body>{children}</body></html>;
}
