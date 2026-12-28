// Le déroulé d'une ouverture : le sodium entre, le potassium sort, puis, ailleurs dans le neurone, le glutamate ouvre un récepteur NMDA. Calcul pur, sans 3D.
// Les durées, en secondes à l'écran, sont choisies pour que chaque étape se voie : tout est très ralenti, et pas partout dans le même rapport.
export type Canal = 'sodium' | 'potassium' | 'nmda';
export const FENETRES: Readonly<Record<Canal, readonly [number, number]>> = { sodium: [0.5, 3.8], potassium: [3.6, 7.3], nmda: [8.2, 11] }; // passage ouvert
export const TRAINE: Readonly<Record<Canal, number>> = { sodium: 0.9, potassium: 0, nmda: 0.9 }; // les derniers ions finissent de s'éloigner ; ceux du filtre à potassium, eux, s'arrêtent à leur place
export const GLUTAMATE = [7.1, 8.2] as const; // il arrive, puis se fixe
export const REPLACE = 12.4; // chaque ion qui a traversé est remplacé, loin du passage : les réserves ne changent presque pas
export const FIN = 13;
export const CYCLE = 15;
export const PREMIERE = 0.6;
export const JAMAIS = 1e3; // âge au repos
export const LIEUX = ['canaux', 'sodium', 'potassium', 'nmda'] as const;
export type Lieu = typeof LIEUX[number];

const BASCULE = 0.35; // s : une porte ne s'ouvre pas d'un coup à l'écran
const SAUT = 2; // au-delà, on rejoue au lieu d'avancer
const lisse = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const departDe = (cycle: number): number => PREMIERE + cycle * CYCLE;

// De 0, fermé, à 1, ouvert.
export function ouverture(canal: Canal, age: number): number {
  const [debut, fin] = FENETRES[canal];
  return lisse(debut, debut + BASCULE, age) * (1 - lisse(fin, fin + BASCULE, age));
}
// Le temps que les ions ont eu pour avancer. Il revient à zéro quand ils sont remplacés.
export function ecoule(canal: Canal, age: number): number {
  const [debut, fin] = FENETRES[canal];
  return age >= REPLACE ? 0 : Math.min(Math.max(0, age - debut), fin - debut + TRAINE[canal]);
}
export const lieuA = (age: number): Lieu => (age < FENETRES.potassium[0] ? 'sodium' : age < GLUTAMATE[0] ? 'potassium' : 'nmda');

export interface Rythme {
  readonly suivre: (instant: number, anime: boolean) => void;
  readonly envoyer: (instant: number) => void;
  readonly age: (instant: number) => number;
  readonly lieu: (instant: number) => Lieu;
}
export function creerRythme(): Rythme {
  let depart = -JAMAIS;
  let jusqua = 0;
  let cycle = 0; // prochaine ouverture spontanée
  let attente = false; // le geste du visiteur sera joué en entier dès que l'ouverture en cours est finie
  let suivi = false; // le visiteur a agi : chaque étape lui est expliquée
  const age = (instant: number): number => Math.min(JAMAIS, instant - depart);
  const rejouer = (instant: number, anime: boolean): void => { // après un saut dans le temps
    const passes = Math.floor((instant - PREMIERE) / CYCLE);
    depart = anime && passes >= 0 ? departDe(passes) : -JAMAIS;
    cycle = Math.max(0, passes + 1);
    [attente, suivi] = [false, false];
  };
  return {
    suivre: (instant, anime) => {
      if (instant < jusqua || instant - jusqua > SAUT) rejouer(instant, anime);
      jusqua = instant;
      if (age(instant) >= FIN) {
        if (attente) [depart, attente] = [instant, false];
        else suivi = false;
      }
      for (; departDe(cycle) <= instant; cycle += 1) if (anime && age(departDe(cycle)) >= FIN) depart = departDe(cycle);
    },
    envoyer: () => { [attente, suivi] = [true, true]; }, // un appui de plus n'allonge pas la file
    age,
    lieu: (instant) => (!suivi ? 'canaux' : attente && age(instant) >= REPLACE ? 'sodium' : lieuA(age(instant))),
  };
}
