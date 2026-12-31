// Le contenu des pages d'information. Les liens mènent ailleurs ; vers les pages du site, l'en-tête et le pied suffisent.
import type { Source } from '@neuromiwa/content';
import type { PageInformation } from '../../navigation';

export type Morceau = string | { readonly texte: string; readonly lien: string };
export type Ligne = string | readonly Morceau[];
export interface Section { readonly titre?: string; readonly lignes?: readonly Ligne[]; readonly liste?: readonly Ligne[] }
export interface Page { readonly description: string; readonly sections: readonly Section[] }
export interface PageProjet extends Page { readonly sources: { readonly titre: string; readonly phrase: string; readonly themes: Readonly<Record<Source['theme'], string>> } }
export interface PageCourbe extends Page { readonly suite: readonly Section[] } // le texte placé sous la courbe ou l'essai
export type Pages = Readonly<Record<Exclude<PageInformation, 'plan' | 'projet' | 'neurone-reglable' | 'entrainer-ia' | 'eeg'>, Page>> & { readonly projet: PageProjet; readonly 'neurone-reglable': PageCourbe; readonly 'entrainer-ia': PageCourbe; readonly eeg: PageCourbe; readonly plan: Pick<Page, 'description'> };
