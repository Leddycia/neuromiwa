// Le plan du site, en une seule place : les échelles à explorer, les pages d'information et le chemin qui mène à chaque vue.
import type { Langue } from '@neuromiwa/content/langues';
import { adresse } from './adresses';
import type { Navigation } from './textes/navigation';

export const ECHELLES = ['cerveau', 'cortex', 'neurone', 'synapse', 'canaux'] as const; // du plus grand au plus petit
export const PAGES_INFORMATION = ['quiz', 'neurone-reglable', 'entrainer-ia', 'eeg', 'aide', 'projet', 'plan', 'mentions-legales', 'confidentialite', 'cookies', 'accessibilite'] as const;
export type PageInformation = typeof PAGES_INFORMATION[number];
export const PAGES_DU_MENU = ['quiz', 'neurone-reglable', 'entrainer-ia', 'eeg', 'aide'] as const satisfies readonly PageInformation[];
export const PAGES_EN_PIED = PAGES_INFORMATION.filter((p) => !PAGES_DU_MENU.some((m) => m === p)); // sans répéter celles du menu

// Une étape du chemin. Sans adresse : la page où l'on est.
export interface Miette { readonly nom: string; readonly adresse?: string }

export const filInformation = (langue: Langue, nav: Navigation, page: PageInformation): readonly Miette[] => [{ nom: nav.accueil, adresse: adresse(langue) }, { nom: nav.pages[page] }];
// Dans une vue, la barre dit déjà où l'on est, et le logo ramène à l'accueil : le chemin ne paraît que dans une partie.
export const filVisite = (langue: Langue, scene: { readonly id: string; readonly nom: string }, partie: string | undefined): readonly Miette[] | undefined =>
  partie ? [{ nom: scene.nom, adresse: adresse(langue, scene.id) }, { nom: partie }] : undefined;

// Remplace {nom} par sa valeur : les noms des boutons viennent toujours des boutons eux-mêmes.
export const remplir = (texte: string, valeurs: Readonly<Record<string, string | number>>): string =>
  texte.replace(/\{(\w+)\}/g, (_, cle: string) => {
    const valeur = valeurs[cle];
    if (valeur === undefined) throw new Error(`Valeur absente : ${cle}`);
    return String(valeur);
  });
