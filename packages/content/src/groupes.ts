// Les volumes de deux groupes de personnes, femmes et hommes, tirés de deux études publiques. Calcul : pipeline/groupes.
import { z } from 'zod';
import donnees from '../eclairages/groupes.json';

const groupe = z.strictObject({
  nombre: z.int().min(100), // assez de personnes pour qu'une courbe ait un sens
  ecartes: z.int().nonnegative(), // mesures très éloignées des autres, retirées du calcul
  moyenne: z.int().positive(), // cm³
  forme: z.array(z.int().min(0).max(1000)), // hauteur de la courbe, à chaque pas de l'axe
  dessous: z.array(z.int().min(0).max(100)), // part du groupe dont le cerveau est moins volumineux, en pour cent
}).refine((g) => g.dessous.every((v, i) => i === 0 || v >= (g.dessous[i - 1] ?? 0)), 'Les pourcentages ne redescendent jamais');

const schema = z.strictObject({
  axe: z.strictObject({ debut: z.int(), fin: z.int(), pas: z.int().positive() }), // cm³
  etudes: z.array(z.strictObject({
    id: z.enum(['jeunes', 'tous-ages']),
    ages: z.tuple([z.int(), z.int()]),
    ecart: z.number(), // de combien la moyenne des hommes dépasse celle des femmes, en pour cent
    recouvrement: z.int().min(0).max(100),
    femmes: groupe,
    hommes: groupe,
  })).min(1),
}).refine(({ axe, etudes }) => etudes.every((e) => [e.femmes, e.hommes].every((g) => [g.forme, g.dessous].every((l) => l.length === (axe.fin - axe.debut) / axe.pas + 1))), 'Une valeur par pas de l’axe');

export type Groupes = z.infer<typeof schema>;
export type Etude = Groupes['etudes'][number];
export type Groupe = Etude['femmes'];
export const lireGroupes = (brut: unknown = donnees): Groupes => schema.parse(brut);
