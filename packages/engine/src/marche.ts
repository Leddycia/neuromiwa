// Se déplacer à l'intérieur d'un modèle : regarder autour de soi, avancer, glisser de côté. La paroi arrête, sans coller.
import { Spherical, Vector3 } from 'three/webgpu';

// L'intérieur d'une scène, dans ses propres unités.
export interface Interieur {
  readonly distance: (place: Vector3) => number; // distance à la surface, négative à l'intérieur
  readonly marge: number; // on reste au moins à cette profondeur
  readonly pas: number; // chemin parcouru pour un cran de molette
}
export interface Allure { readonly devant: number; readonly cote: number; readonly haut: number; readonly tour: number } // de -1 à 1, tant que les touches sont tenues
export const IMMOBILE: Allure = { devant: 0, cote: 0, haut: 0, tour: 0 };

const REPRISE_MARCHE = 6; // par seconde : le mouvement part et finit en douceur
const REPRISE_REGARD = 14; // le regard colle davantage à la main
const VITESSE_MAX = 16; // pas par seconde
const VITESSE_TOUCHES = 6;
const TOUR_TOUCHES = 1.1; // radians par seconde
const ELAN_MAX = 8; // pas en attente : la molette lâchée, on s'arrête vite
const POLE = 0.15; // radians : jamais la tête en bas
const INSISTE_S = 0.6; // arrêté par la paroi aussi longtemps, le visiteur demande à aller plus loin
const HAUT = new Vector3(0, 1, 0);

// Vers où la surface est la plus proche.
function versLaParoi({ distance, pas }: Interieur, place: Vector3): Vector3 {
  const ecart = pas / 2;
  const pente = (axe: Vector3): number => distance(place.clone().addScaledVector(axe, ecart)) - distance(place.clone().addScaledVector(axe, -ecart));
  return new Vector3(pente(new Vector3(1, 0, 0)), pente(HAUT), pente(new Vector3(0, 0, 1))).normalize();
}

// La part d'un déplacement que la paroi permet : tout, ou ce qui la longe, ou rien.
function longer(interieur: Interieur, place: Vector3, voulu: Vector3): Vector3 {
  const { distance, marge } = interieur;
  const limite = Math.max(-marge, distance(place)); // celui qui vient d'entrer peut toujours aller plus profond
  if (distance(place.clone().add(voulu)) <= limite) return voulu;
  const paroi = versLaParoi(interieur, place);
  const permis = voulu.clone().addScaledVector(paroi, -Math.max(0, voulu.dot(paroi)));
  for (let essai = 0; essai < 4; essai += 1) { // la paroi est courbe : on revient un peu vers l'intérieur
    const exces = distance(place.clone().add(permis)) - limite;
    if (exces <= 0) return permis;
    permis.addScaledVector(versLaParoi(interieur, place.clone().add(permis)), -exces * 1.2);
  }
  return distance(place.clone().add(permis)) <= limite ? permis : new Vector3();
}

// Chemin libre devant soi, au plus « voulu » : une plongée ne perce pas la paroi.
export function placeDevant(place: Vector3, sens: Vector3, voulu: number, { distance, marge }: Interieur): number {
  const morceau = marge / 6;
  let libre = morceau;
  while (libre < voulu && distance(place.clone().addScaledVector(sens, libre + morceau)) < -marge / 2) libre += morceau;
  return Math.min(libre, voulu);
}

export interface Marche {
  readonly regarder: (tour: number, montee: number) => void; // radians, l'image suit la main
  readonly pousser: (cote: number, haut: number, devant: number) => void;
  readonly tenir: (allure: Allure) => void;
  readonly arreter: () => void;
  readonly bloquee: () => boolean; // il avance droit contre la paroi depuis un moment
  readonly insiste: () => boolean; // il l'est depuis plus longtemps, touche tenue : au clavier, c'est la façon d'aller plus loin
  readonly avancer: (pas: number, place: Vector3, cible: Vector3, interieur: Interieur) => void; // déplace la caméra et le point visé
}

export function creerMarche(): Marche {
  let regard = { tour: 0, montee: 0 };
  let reste = new Vector3(); // côté, haut, devant
  let allure = IMMOBILE;
  let contre = 0; // secondes passées contre la paroi

  const tourner = (duree: number, place: Vector3, cible: Vector3): void => {
    const part = 1 - Math.exp(-duree * REPRISE_REGARD);
    const [tour, montee] = [regard.tour * part - allure.tour * TOUR_TOUCHES * duree, regard.montee * part];
    regard = { tour: regard.tour * (1 - part), montee: regard.montee * (1 - part) };
    if (tour === 0 && montee === 0) return;
    if (allure.tour !== 0) contre = 0; // il se tourne : il ne pousse plus au même endroit
    const vers = new Spherical().setFromVector3(cible.clone().sub(place));
    vers.theta += tour;
    vers.phi = Math.min(Math.PI - POLE, Math.max(POLE, vers.phi - montee));
    cible.setFromSpherical(vers).add(place);
  };
  const bouger = (duree: number, place: Vector3, cible: Vector3, interieur: Interieur): void => {
    const { pas } = interieur;
    reste.add(new Vector3(allure.cote, allure.haut, allure.devant).multiplyScalar(VITESSE_TOUCHES * pas * duree)).clampLength(0, ELAN_MAX * pas);
    const fait = reste.clone().multiplyScalar(1 - Math.exp(-duree * REPRISE_MARCHE)).clampLength(0, VITESSE_MAX * pas * duree);
    if (fait.length() < pas * 1e-5) { reste = new Vector3(); return; }
    reste.sub(fait);
    const devant = cible.clone().sub(place).normalize();
    const droite = devant.clone().cross(HAUT).normalize();
    const dessus = droite.clone().cross(devant);
    const voulu = droite.multiplyScalar(fait.x).addScaledVector(dessus, fait.y).addScaledVector(devant, Math.max(0, fait.z));
    const permis = longer(interieur, place, voulu);
    const pousse = fait.z > Math.hypot(fait.x, fait.y); // surtout de côté, il ne pousse plus, même s'il reste de l'élan vers l'avant
    const bute = pousse && permis.dot(devant) < fait.z * 0.25;
    contre = bute ? contre + duree : 0;
    if (bute) reste.z = Math.min(reste.z, pas); // la paroi absorbe l'élan : ce qu'il fait ensuite compte tout de suite
    permis.addScaledVector(devant, Math.min(0, fait.z)); // en reculant, on peut sortir
    place.add(permis);
    cible.add(permis);
  };
  return {
    regarder: (tour, montee) => { regard = { tour: regard.tour + tour, montee: regard.montee + montee }; contre = 0; },
    pousser: (cote, haut, devant) => { reste.add(new Vector3(cote, haut, devant)); },
    tenir: (nouvelle) => { allure = nouvelle; },
    arreter: () => { regard = { tour: 0, montee: 0 }; reste = new Vector3(); allure = IMMOBILE; contre = 0; },
    bloquee: () => contre >= INSISTE_S,
    insiste: () => allure.devant > 0 && contre >= INSISTE_S * 2,
    avancer: (duree, place, cible, interieur) => { tourner(duree, place, cible); bouger(duree, place, cible, interieur); },
  };
}
