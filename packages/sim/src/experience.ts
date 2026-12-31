// L'expérience du neurone réglable : un courant constant pendant un moment, et la tension de la membrane qui répond.
// Le même calcul existe en Python (calculs/neurone/neurone.py), résolu par une autre méthode : un essai compare les deux.
import { auRepos, avancer, REFERENCE_C, type Canaux, type Membrane } from './membrane';

export interface Reglage extends Canaux { readonly courant: number; readonly duree: number } // µA/cm², ms
export interface Releve {
  readonly pas: number; // entre deux tensions, en ms
  readonly tensions: readonly number[]; // mV
  readonly impulsions: readonly number[]; // l'instant de chacune, en ms
}

export const MESURE = { debut: 10, fin: 100 } as const; // ms : le courant commence à « debut », la mesure s'arrête à « fin »
export const COMPLET: Reglage = { courant: 10, duree: 50, sodium: 1, potassium: 1 };
const PAS_MS = 0.01;
const PAR_RELEVE = 10; // un relevé tous les dix pas
const IMPULSION_MV = 0; // la tension passe au-dessus : c'est une impulsion

export function mesurer({ courant, duree, sodium, potassium }: Reglage): Releve {
  const canaux = { sodium, potassium };
  const arret = MESURE.debut + duree;
  let membrane: Membrane = auRepos();
  const tensions = [membrane.v];
  const impulsions: number[] = [];
  for (let rang = 0; rang < MESURE.fin / PAS_MS; rang += 1) {
    const milieu = (rang + 0.5) * PAS_MS; // au milieu du pas : le courant commence et s'arrête sur le bon pas, malgré les arrondis
    const suivante = avancer(membrane, milieu > MESURE.debut && milieu < arret ? courant : 0, PAS_MS, REFERENCE_C, canaux);
    if (membrane.v < IMPULSION_MV && suivante.v >= IMPULSION_MV) impulsions.push((rang + (IMPULSION_MV - membrane.v) / (suivante.v - membrane.v)) * PAS_MS);
    membrane = suivante;
    if ((rang + 1) % PAR_RELEVE === 0) tensions.push(membrane.v);
  }
  return { pas: PAS_MS * PAR_RELEVE, tensions, impulsions };
}
