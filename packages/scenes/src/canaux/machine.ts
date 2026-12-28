// La face « machine » : un transistor, coupé lui aussi. Quand une tension arrive sur sa grille, des électrons passent d'une borne à l'autre. Illustration.
import { IcosahedronGeometry, Mesh, MeshBasicNodeMaterial, Vector3, type BufferGeometry, type Node } from 'three/webgpu';
import { float, mix, positionLocal, sin, smoothstep, transformNormalToView, normalLocal, varying, vec3 } from 'three/tsl';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Contexte } from '@neuromiwa/engine';
import { assembler, marquer, seul, type Artificiel } from '../artificiel';
import { creerHasard } from '../cerveau/fibres';
import { compter, instances } from '../synapse/acteurs';

const CYCLE_S = 4.4;
const [OUVRE, FERME, FIGE] = [0.3, 2.8, 1.5]; // s dans le cycle ; en mouvement réduit, on voit le courant au milieu de son trajet
const [TRAJET_S, SUITE_S, EFFACE_S] = [0.85, 0.15, 0.4];
const [ELECTRONS, FACES] = [20, 2]; // la même file sur chaque face : on la voit de partout
const RAYON = 0.02;
const [BORNE, GRILLE, SOCLE, CANAL] = [0, 1, 2, 3]; // les rôles
const [ENTREE, SORTIE, HAUTEUR, DEVANT] = [0.25, -0.25, -0.035, 0.245]; // le canal, de gauche à droite pour le visiteur
export const MILIEU = new Vector3(0, 0.02, 0); // sous la grille

function bloc(taille: readonly [number, number, number], x: number, y: number, role: number, poids: number): BufferGeometry {
  const forme = new RoundedBoxGeometry(...taille, 3, 0.022).translate(x, y, 0);
  return marquer(forme.index ? forme.toNonIndexed() : forme, 0, poids, role);
}

function creerElectrons(instant: Node<'float'>, { temps, vivant }: Contexte, cote: Node<'bool'>): Mesh {
  const hasard = creerHasard(1947);
  const depuis = (x: number): readonly number[] => Array.from({ length: ELECTRONS }, () => [x + (hasard() - 0.5) * 0.2, 0.05 + (hasard() - 0.5) * 0.15, 0]).flat();
  const [de, vers] = [instances<'vec3'>(depuis(0.38), 3), instances<'vec3'>(depuis(-0.38), 3)];
  const rang = instances<'float'>(Array.from({ length: ELECTRONS }, (_, i) => Math.floor(i / FACES)), 1);
  const face = instances<'float'>(Array.from({ length: ELECTRONS }, (_, i) => (i % FACES === 0 ? -DEVANT : DEVANT)), 1);
  const avance = instant.sub(OUVRE + 0.1).sub(rang.mul(SUITE_S)).div(TRAJET_S).clamp(0, 1);
  const [entree, sortie] = [vec3(ENTREE, HAUTEUR, 0), vec3(SORTIE, HAUTEUR, 0)];
  const place = avance.lessThan(0.25).select(mix(de, entree, avance.div(0.25)), avance.lessThan(0.75).select(mix(entree, sortie, avance.sub(0.25).div(0.5)), mix(sortie, vers, avance.sub(0.75).div(0.25))));
  const agite = vec3(sin(temps.mul(5.1).add(rang.mul(2.1))), sin(temps.mul(4.3).add(rang.mul(3.7))), 0).mul(0.006).mul(vivant);
  // Arrivés, ils s'effacent, et d'autres paraissent au départ : dans un circuit, le courant continue.
  const part = smoothstep(CYCLE_S - EFFACE_S * 2, CYCLE_S - EFFACE_S, instant).oneMinus();
  const vient = smoothstep(0, OUVRE, instant);
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  matiere.positionNode = positionLocal.mul(part.mul(vient)).add(place).add(agite).add(vec3(0, 0, face));
  matiere.colorNode = vec3(0.62, 0.9, 1).mul(varying(transformNormalToView(normalLocal)).y.mul(0.25).add(0.8));
  matiere.maskNode = cote;
  const maille = new Mesh(new IcosahedronGeometry(RAYON, 2), matiere);
  maille.count = ELECTRONS;
  maille.frustumCulled = false;
  return maille;
}

export function creerMachine(contexte: Contexte, cote: Node<'bool'>): Artificiel {
  const { temps, vivant } = contexte;
  const instant = mix(float(FIGE), temps.div(CYCLE_S).fract().mul(CYCLE_S), vivant);
  const tension = smoothstep(OUVRE - 0.2, OUVRE, instant).mul(smoothstep(FERME, FERME + 0.25, instant).oneMinus());
  const corps = assembler([
    bloc([0.3, 0.24, 0.48], -0.37, 0.05, BORNE, 1), bloc([0.3, 0.24, 0.48], 0.37, 0.05, BORNE, 1),
    bloc([0.48, 0.07, 0.48], 0, HAUTEUR, CANAL, 0.8),
    bloc([0.36, 0.18, 0.48], 0, 0.2, GRILLE, 1), bloc([0.09, 0.26, 0.09], 0, 0.4, GRILLE, 0.8), // la grille et son fil
    bloc([1.2, 0.18, 0.56], 0, -0.18, SOCLE, 0.35),
  ], tension.mul(seul(GRILLE).mul(0.45).add(seul(CANAL).mul(0.3))), float(1), cote);
  const electrons = creerElectrons(instant, contexte, cote);
  corps.forme.add(electrons);
  return {
    forme: corps.forme,
    triangles: corps.triangles + compter(electrons.geometry) * ELECTRONS,
    liberer: () => { electrons.geometry.dispose(); [electrons.material].flat().forEach((m) => { m.dispose(); }); corps.liberer(); },
  };
}
