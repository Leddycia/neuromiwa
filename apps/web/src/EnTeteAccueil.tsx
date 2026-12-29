'use client';
// L'en-tête des pages sans 3D, avec le même menu que la visite : le mouvement se réduit dès la première page.
import { useCallback, useState, type ReactNode } from 'react';
import type { Langue } from '@neuromiwa/content/langues';
import { EnTete } from './EnTete';
import type { Miette } from './navigation';
import { PanneauMenu } from './PanneauMenu';
import { suivreIci } from './suivreIci';
import type { Textes } from './textes';
import type { Navigation } from './textes/navigation';

interface Proprietes { readonly langue: Langue; readonly textes: Textes; readonly nav: Navigation; readonly chemin: string; readonly miettes?: readonly Miette[]; readonly scene?: string }

export function EnTeteAccueil({ langue, textes, nav, chemin, miettes, scene }: Proprietes): ReactNode {
  const [ouvert, setOuvert] = useState(false);
  const fermer = useCallback(() => { setOuvert(false); }, []);
  return (
    <>
      <EnTete langue={langue} textes={textes} nav={nav} chemin={chemin} miettes={miettes} surMenu={suivreIci(() => { setOuvert(true); })} />
      <PanneauMenu scene={scene} langue={langue} chemin={chemin} textes={textes} nav={nav} ouvert={ouvert} surFermer={fermer} />
    </>
  );
}
