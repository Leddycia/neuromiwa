// Le quiz : trois questions par vue. Chaque réponse se trouve déjà sur le site, dans une carte ou une comparaison, avec ses sources.
import { z } from 'zod';
import donnees from '../quiz/quiz.json';
import type { Mode } from './fiches';
import type { Langue } from './langues';
import { relecture } from './schema';

const tenirEn = (mots: number) => z.string().trim().min(10).refine((t) => t.split(/\s+/).length <= mots, `Ce texte tient en ${mots} mots au plus`);
const reponse = z.string().trim().min(2).max(70);
const id = z.string().regex(/^[a-z][a-z0-9-]*$/);
const texte = z.object({
  question: tenirEn(20),
  choix: z.tuple([reponse, reponse, reponse]).refine((c) => new Set(c).size === c.length, 'Les trois réponses sont différentes'),
  explication: tenirEn(40),
  statut: z.enum(['brouillon', 'relu', 'publie']),
  relecture: relecture.optional(),
}).refine((t) => t.statut === 'brouillon' || t.relecture, 'Un texte relu ou publié porte le nom de la personne qui l’a relu');
const traduction = z.intersection(texte, z.object({ revisionTraduite: z.int().positive() }));

const schema = z.array(z.strictObject({
  id,
  scene: z.string().regex(/^[a-z]+$/),
  vers: z.union([z.strictObject({ partie: id }), z.strictObject({ comparaison: id })]), // où la réponse se lit dans la visite
  juste: z.int().min(0).max(2), // la place de la bonne réponse, la même dans les trois langues
  revision: z.int().positive(),
  textes: z.strictObject({ fr: texte, ht: traduction, en: traduction }),
}).refine((q) => [q.textes.ht, q.textes.en].every((t) => t.revisionTraduite <= q.revision), 'Une traduction ne peut pas être en avance sur le français'))
  .refine((l) => new Set(l.map((q) => q.id)).size === l.length, 'Deux questions portent le même identifiant');
export type FicheQuestion = z.infer<typeof schema>[number];

export interface Question {
  readonly id: string;
  readonly scene: string;
  readonly vers: { readonly partie: string } | { readonly comparaison: string };
  readonly juste: number;
  readonly question: string;
  readonly choix: readonly string[];
  readonly explication: string;
}

export function lireQuiz(brut: unknown = donnees): readonly FicheQuestion[] { return schema.parse(brut); }

export function quizPour(langue: Langue, mode: Mode, liste: readonly FicheQuestion[] = lireQuiz()): readonly Question[] {
  return liste.map(({ id: nom, scene, vers, juste, revision, textes }): Question => {
    const t = textes[langue];
    const enRetard = 'revisionTraduite' in t && Number(t.revisionTraduite) < revision;
    if (mode === 'en-ligne' && (t.statut !== 'publie' || enRetard)) throw new Error(`Mise en ligne refusée : la question « ${nom} » n'est pas publiée en « ${langue} »`);
    return { id: nom, scene, vers, juste, question: t.question, choix: t.choix, explication: t.explication };
  });
}
