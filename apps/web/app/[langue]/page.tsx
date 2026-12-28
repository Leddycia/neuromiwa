import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { comparaisonsPour } from '@neuromiwa/content';
import { adresse } from '../../src/adresses';
import { EnTeteAccueil } from '../../src/EnTeteAccueil';
import { Entree } from '../../src/Entree';
import { PiedDePage } from '../../src/LiensInformation';
import { autresLangues, langueConnue } from '../../src/langue';
import { MODE } from '../../src/reglages';
import { textesPour } from '../../src/textes';
import { NAVIGATION } from '../../src/textes/navigation';

interface Proprietes { readonly params: Promise<{ langue: string }> }

export const generateMetadata = async ({ params }: Proprietes): Promise<Metadata> => ({ alternates: autresLangues(adresse((await params).langue)) });

export default async function Accueil({ params }: Proprietes): Promise<ReactNode> {
  const langue = langueConnue((await params).langue);
  const textes = textesPour(langue, MODE);
  const nav = NAVIGATION[langue];
  return (
    <div className="page">
      <div className="accueil">
        <EnTeteAccueil langue={langue} textes={textes} nav={nav} chemin={adresse(langue)} scene="cerveau" />
        <Entree langue={langue} textes={textes} comparaisons={comparaisonsPour(langue, MODE)} />
      </div>
      <PiedDePage langue={langue} nav={nav} />
    </div>
  );
}
