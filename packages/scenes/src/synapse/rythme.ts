// Le déroulé d'une transmission : l'impulsion arrive, des vésicules s'ouvrent, les molécules traversent, l'épine répond. Calcul pur, sans 3D.
// Les durées, en secondes à l'écran, sont choisies pour que chaque étape se voie : tout est ralenti, et pas partout dans le même rapport.
export const VOIES = 3; // transmissions visibles en même temps ; chacune ouvre ses propres vésicules
export const ARRIVEE = 1.1; // l'impulsion atteint le contact
export const OUVERTURE = 0.45;
export const TRAVERSEE = 0.8; // de la membrane du bouton aux récepteurs
export const REPONSE = 1.8; // depuis le départ : l'épine commence à répondre
export const RETRAIT = [3.1, 4.3] as const; // les molécules quittent la fente
export const RETOUR = [3.4, 5.6] as const; // d'autres vésicules prennent la place
export const FIN = 6;
export const JAMAIS = 1e3; // âge d'une voie au repos

const CYCLE = 7;
const PREMIERE = 0.5;
const ECART_MIN = 0.9; // entre deux impulsions du visiteur
const CALME = 10; // après un geste, la synapse lui laisse la main ; l'annonce reste affichée d'autant
const SAUT = 2; // au-delà, on rejoue au lieu d'avancer

export const LIEUX = ['synapse', 'arrivee', 'liberation'] as const;
export interface Rythme {
  readonly suivre: (instant: number, anime: boolean) => void;
  readonly envoyer: (instant: number) => void;
  readonly age: (voie: number, instant: number) => number;
  readonly lieu: (instant: number) => typeof LIEUX[number];
}

const departDe = (cycle: number): number => PREMIERE + cycle * CYCLE;

export function creerRythme(): Rythme {
  let departs: readonly number[] = Array.from({ length: VOIES }, () => -JAMAIS);
  let jusqua = 0;
  let cycle = 0; // prochaine transmission spontanée
  let suivante = 0; // voie de la prochaine transmission
  let dernierGeste = -Infinity;
  let premiere = Infinity; // départ de la première impulsion du visiteur, dans la série en cours
  let attente = 0; // gestes à honorer dès qu'une voie est libre
  const age = (voie: number, instant: number): number => Math.min(JAMAIS, instant - (departs[voie] ?? -JAMAIS));
  const partir = (depart: number): void => {
    departs = departs.map((d, i) => (i === suivante ? depart : d));
    suivante = (suivante + 1) % VOIES;
  };
  const libre = (instant: number): boolean => age(suivante, instant) >= FIN && departs.every((d) => instant - d >= ECART_MIN);
  const rejouer = (instant: number): void => { // après un saut dans le temps : les transmissions spontanées qui seraient en cours
    departs = departs.map(() => -JAMAIS);
    cycle = Math.max(0, Math.ceil((instant - FIN - PREMIERE) / CYCLE));
    suivante = cycle % VOIES;
    [attente, dernierGeste, premiere] = [0, -Infinity, Infinity]; // l'impulsion du visiteur n'est plus là : ne plus l'annoncer
  };
  return {
    age,
    suivre: (instant, anime) => {
      if (instant < jusqua || instant - jusqua > SAUT) rejouer(instant);
      jusqua = instant;
      for (; departDe(cycle) <= instant; cycle += 1) if (anime && instant - dernierGeste > CALME && libre(departDe(cycle))) partir(departDe(cycle));
      if (attente > 0 && libre(instant)) {
        premiere = Math.min(premiere, instant);
        partir(instant);
        attente -= 1;
      }
    },
    envoyer: (instant) => {
      if (instant - dernierGeste > CALME) premiere = Infinity; // une nouvelle série
      dernierGeste = instant;
      attente = Math.min(1, attente + 1); // un appui de plus n'allonge pas la file : la synapse ne se rejoue pas toute seule ensuite
    },
    lieu: (instant) => {
      if (instant - dernierGeste > CALME) return 'synapse';
      return instant >= premiere + ARRIVEE ? 'liberation' : 'arrivee';
    },
  };
}
