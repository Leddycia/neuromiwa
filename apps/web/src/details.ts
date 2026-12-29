// Les petites lignes sous le texte d'une carte : une mesure, puis d'où vient la forme affichée.
import type { Structure } from '@neuromiwa/scenes/structures';
import type { Langue } from '@neuromiwa/content/langues';
import { nombre } from './nombre';
import type { Textes } from './textes';

export function detailsDe(scene: string, { id, volumeCm3, longueurMm, cellules, fidelite, famille }: Structure, langue: Langue, { carte }: Pick<Textes, 'carte'>): readonly string[] {
  const mesures = [
    volumeCm3 === undefined ? null : carte.volume.replace('{v}', nombre(langue, volumeCm3, 1)),
    longueurMm === undefined ? null : carte.longueur.replace('{v}', nombre(langue, longueurMm, 1)),
    cellules === undefined ? null : carte.cellules.replace('{v}', nombre(langue, cellules, 0)),
  ].filter((t) => t !== null);
  // Un neurone ou une synapse sont relevés dans du tissu, une protéine l'est atome par atome ; une région du cerveau est découpée dans l'IRM. Une partie peut avoir sa propre origine.
  const origine = fidelite === 'schematique' ? carte.schematique[scene] : (volumeCm3 === undefined ? carte.releve[`${scene}-${id}`] ?? carte.releve[`${scene}-${famille}`] ?? carte.releve[scene] : undefined) ?? carte[fidelite];
  return origine ? [...mesures, origine] : mesures;
}
