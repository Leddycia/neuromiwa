'use client';
// Une erreur imprévue dans une page : on le dit simplement, et le visiteur peut réessayer ou repartir de l'accueil.
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { LANGUES, type Langue } from '@neuromiwa/content/langues';
import { adresse } from './adresses';
import { LANGUE_SECOURS } from './detection';
import { NAVIGATION } from './textes/navigation';

export function useLangueDePage(): Langue {
  const debut = usePathname().split('/')[1];
  return LANGUES.find((l) => l === debut) ?? LANGUE_SECOURS;
}

export function PageErreur(): ReactNode {
  const langue = useLangueDePage();
  const { erreur, accueil } = NAVIGATION[langue];
  return (
    <div className="infos erreur">
      <header className="entete"><img className="marque" src="/logo.svg" alt="Neuromiwa" width={158} height={26} /></header>
      <main>
        <h1>{erreur.titre}</h1>
        <p>{erreur.texte}</p>
        <div className="rang">
          <button type="button" className="principal" onClick={() => { location.reload(); }}>{erreur.reessayer}</button>
          <a className="bouton" href={adresse(langue)}>{accueil}</a>
        </div>
      </main>
    </div>
  );
}
