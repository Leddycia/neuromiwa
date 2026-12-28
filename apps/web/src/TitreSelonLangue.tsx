'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { LANGUES, type Langue } from '@neuromiwa/content/langues';

// La page introuvable est la même pour les trois langues : le titre de l'onglet suit celle que le script a choisie.
export function TitreSelonLangue({ titres, secours }: { readonly titres: Readonly<Record<Langue, string>>; readonly secours: Langue }): ReactNode {
  const [langue, setLangue] = useState(secours);
  useEffect(() => { setLangue(LANGUES.find((l) => l === document.documentElement.lang) ?? secours); }, [secours]);
  return <title>{titres[langue]}</title>;
}
