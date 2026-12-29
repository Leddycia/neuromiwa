// Les éclairages : une carte sur le cerveau en général, qui ne parle d'aucune structure en particulier.
import { z } from 'zod';
import donnees from '../eclairages/eclairages.json';
import type { Mode } from './fiches';
import { lireGroupes, type Groupes } from './groupes';
import type { Langue } from './langues';
import { relecture } from './schema';
import { lireSources, referencesPour, type Reference } from './sources';

const tenirEn = (mots: number) => z.string().trim().min(10).refine((t) => t.split(/\s+/).length <= mots, `Ce texte tient en ${mots} mots au plus`);
const texte = z.object({
  nom: z.string().trim().min(2).max(40),
  phrase: tenirEn(25),
  detail: tenirEn(14), // d'où viennent les chiffres : l'étiquette de fidélité de la carte
  savoirPlus: tenirEn(80),
  statut: z.enum(['brouillon', 'relu', 'publie']),
  relecture: relecture.optional(),
}).refine((t) => t.statut === 'brouillon' || t.relecture, 'Un texte relu ou publié porte le nom de la personne qui l’a relu');
const traduction = z.intersection(texte, z.object({ revisionTraduite: z.int().positive() }));

const schema = z.array(z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/),
  scene: z.string().regex(/^[a-z]+$/), // l'échelle où la carte s'ouvre
  revision: z.int().positive(),
  sources: z.array(z.string().regex(/^S\d+$/)).min(1, 'Un éclairage cite au moins une source'),
  graphique: z.strictObject({ sources: z.array(z.string().regex(/^S\d+$/)).min(1) }).optional(), // les deux groupes, et les études dont ils viennent
  textes: z.strictObject({ fr: texte, ht: traduction, en: traduction }),
}).refine((e) => [e.textes.ht, e.textes.en].every((t) => t.revisionTraduite <= e.revision), 'Une traduction ne peut pas être en avance sur le français'))
  .refine((l) => new Set(l.map((e) => e.id)).size === l.length, 'Deux éclairages portent le même identifiant');
export type FicheEclairage = z.infer<typeof schema>[number];

export interface Eclairage {
  readonly id: string;
  readonly nom: string;
  readonly phrase: string;
  readonly detail: string;
  readonly savoirPlus: string;
  readonly sources: readonly Reference[];
  readonly graphique: { readonly groupes: Groupes; readonly sources: readonly Reference[] } | null;
}

export function lireEclairages(brut: unknown = donnees): readonly FicheEclairage[] { return schema.parse(brut); }

export function eclairagesPour(scene: string, langue: Langue, mode: Mode, liste: readonly FicheEclairage[] = lireEclairages()): readonly Eclairage[] {
  const registre = lireSources();
  return liste.filter((e) => e.scene === scene).map(({ id, revision, sources, graphique, textes }): Eclairage => {
    const t = textes[langue];
    const enRetard = 'revisionTraduite' in t && Number(t.revisionTraduite) < revision;
    if (mode === 'en-ligne' && (t.statut !== 'publie' || enRetard)) throw new Error(`Mise en ligne refusée : l'éclairage « ${id} » n'est pas publié en « ${langue} »`);
    return { id, nom: t.nom, phrase: t.phrase, detail: t.detail, savoirPlus: t.savoirPlus, sources: referencesPour(sources, registre),
      graphique: graphique ? { groupes: lireGroupes(), sources: referencesPour(graphique.sources, registre) } : null };
  });
}
