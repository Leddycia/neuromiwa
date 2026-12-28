// Le contenu des pages d'information. Les liens mènent ailleurs ; vers les pages du site, l'en-tête et le pied suffisent.
import type { PageInformation } from '../../navigation';

export type Morceau = string | { readonly texte: string; readonly lien: string };
export type Ligne = string | readonly Morceau[];
export interface Section { readonly titre?: string; readonly lignes?: readonly Ligne[]; readonly liste?: readonly Ligne[] }
export interface Page { readonly description: string; readonly sections: readonly Section[] }
export type Pages = Readonly<Record<Exclude<PageInformation, 'plan'>, Page>> & { readonly plan: Pick<Page, 'description'> };
