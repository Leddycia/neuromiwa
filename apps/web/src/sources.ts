// Toutes les sources du registre, rangées par sujet, pour la page « Projet et méthode ».
import { lireSources, referencesPour, type Reference, type Source } from '@neuromiwa/content';

const THEMES = ['cerveau', 'ia', 'pont'] as const satisfies readonly Source['theme'][];

export interface SourceAffichee extends Reference { readonly langue: Source['langue'] }
export interface Groupe { readonly theme: Source['theme']; readonly sources: readonly SourceAffichee[] }

export function sourcesParTheme(registre: readonly Source[] = lireSources()): readonly Groupe[] {
  return THEMES.map((theme) => ({
    theme,
    sources: registre.filter((s) => s.theme === theme)
      .flatMap((s) => referencesPour([s.id], [s]).map((r) => ({ ...r, langue: s.langue })))
      .toSorted((a, b) => a.texte.localeCompare(b.texte, 'en')),
  }));
}
