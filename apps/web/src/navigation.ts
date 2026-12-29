// Le plan du site, en une seule place : les échelles à explorer, les pages d'information et le chemin qui mène à chaque vue.
import type { Langue } from '@neuromiwa/content/langues';
import { adresse } from './adresses';
import type { Navigation } from './textes/navigation';

export const ECHELLES = ['cerveau', 'cortex', 'neurone', 'synapse', 'canaux'] as const; // du plus grand au plus petit
export const PAGES_INFORMATION = ['quiz', 'aide', 'plan', 'mentions-legales', 'confidentialite', 'cookies', 'accessibilite'] as const;
export type PageInformation = typeof PAGES_INFORMATION[number];
export const PAGES_EN_PIED = PAGES_INFORMATION.filter((p) => p !== 'quiz' && p !== 'aide'); // déjà en haut de chaque page

// Une étape du chemin. Sans adresse : la page où l'on est.
export interface Miette { readonly nom: string; readonly adresse?: string }

export const filInformation = (langue: Langue, nav: Navigation, page: PageInformation): readonly Miette[] => [{ nom: nav.accueil, adresse: adresse(langue) }, { nom: nav.pages[page] }];
export function filVisite(langue: Langue, nav: Navigation, scene: { readonly id: string; readonly nom: string }, partie: string | undefined): readonly Miette[] {
  const accueil = { nom: nav.accueil, adresse: adresse(langue) };
  return partie ? [accueil, { nom: scene.nom, adresse: adresse(langue, scene.id) }, { nom: partie }] : [accueil, { nom: scene.nom }];
}

// Remplace {nom} par sa valeur : les noms des boutons viennent toujours des boutons eux-mêmes.
export const remplir = (texte: string, valeurs: Readonly<Record<string, string | number>>): string =>
  texte.replace(/\{(\w+)\}/g, (_, cle: string) => {
    const valeur = valeurs[cle];
    if (valeur === undefined) throw new Error(`Valeur absente : ${cle}`);
    return String(valeur);
  });
