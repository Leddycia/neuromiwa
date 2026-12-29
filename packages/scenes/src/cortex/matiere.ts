// L'aspect du cortex : des neurones translucides où passe un signal, et une foule de corps cellulaires. Une seule matière pour chacun.
import { InstancedBufferAttribute, MeshBasicNodeMaterial, Sprite, SpriteNodeMaterial, type Node, type NodeMaterial, type UniformNode } from 'three/webgpu';
import {
  cameraPosition, color, float, instancedBufferAttribute, mix, normalLocal, normalView, positionLocal, positionViewDirection, positionWorld, screenSize, sin, smoothstep, uniform, uv, varying, vec3, vertexColor,
} from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { COULEUR_ONDE, profil } from '../cerveau/lueur';
import type { Milieu } from '../synapse/matiere';
import type { Cellules } from './cellules';
import { ageDuSignal, COUCHES, ECART_S, PORTEE_MM, VITESSE } from './rythme';

type Reel = Node<'float'>;
type Vecteur = Node<'vec3'>;
interface Etat { readonly presence: UniformNode<'float', number>; readonly age: UniformNode<'float', number>; readonly couleur: string }
export interface Couches {
  readonly etats: readonly Etat[];
  readonly suivre: (instant: number, anime: boolean) => void;
  readonly isoler: (rang: number | null) => void;
}

const CHEMIN_MAX_MM = 2; // valeur 1 dans le modèle
const [RAYON_MAX_MM, COUCHES_MAX] = [0.005, 8];
const DEMI_PIXELS = 0.62; // une branche plus fine que l'écran garde cette largeur, et pâlit d'autant
const GONFLEMENT = 0.4; // en demi-pixels : le signal élargit un peu les branches
const [EFFACE, EFFACE_CELLULE] = [0.13, 0.1];
const [AVANT_MM, ARRIERE_MM] = [0.03, 0.12];
const ONDULATION_MM = 0.0022;
const GROSSE_MM = [0.0065, 0.0085] as const; // les corps les plus gros sont presque tous des neurones : eux seuls s'éclairent
const LUMIERE = vec3(-0.48, 0.62, 0.62);

export function creerCouches(couleurs: readonly string[]): Couches {
  const etats = couleurs.map((couleur, i) => ({ couleur, presence: uniform(1), age: uniform(ageDuSignal(i + 1, 0)) }));
  if (etats.length !== COUCHES) throw new Error(`${COUCHES} couches attendues`);
  return {
    etats,
    suivre: (instant, anime) => { etats.forEach((e, i) => { e.age.value = anime ? ageDuSignal(i + 1, instant) : ageDuSignal(i + 1, 0); }); },
    isoler: (rang) => { etats.forEach((e, i) => { e.presence.value = rang === null || i + 1 === rang ? 1 : 0; }); },
  };
}

// Ce que vaut un réglage dans la couche de ce sommet. Chaque sommet ne connaît que le numéro de la sienne.
const seul = (rang: Reel, i: number): Reel => rang.sub(i + 1).abs().lessThan(0.5).select(float(1), float(0));
const choisir = (etats: readonly Etat[], rang: Reel, lire: (e: Etat) => Reel): Reel => etats.reduce<Reel>((total, e, i) => total.add(lire(e).mul(seul(rang, i))), float(0));
const teinter = (etats: readonly Etat[], rang: Reel): Vecteur => etats.reduce<Vecteur>((total, e, i) => total.add(color(e.couleur).mul(seul(rang, i))), vec3(0));
// Le tissu vivant ondule un peu, d'un seul tenant : les cellules et leurs branches bougent ensemble.
const houle = (lieu: Vecteur, { temps, vivant }: Contexte): Vecteur =>
  vec3(sin(temps.mul(0.52).add(lieu.y.mul(5.1))), sin(temps.mul(0.41).add(lieu.x.mul(6.3))), sin(temps.mul(0.47).add(lieu.y.mul(4.2)).add(lieu.x.mul(3.1)))).mul(ONDULATION_MM).mul(vivant);
const pixelA = (lieu: Vecteur, { camera }: Contexte): Reel => cameraPosition.distance(lieu).mul(2 * Math.tan((camera.fov * Math.PI) / 360)).div(screenSize.y);

export function creerMatiereNeurones(contexte: Contexte, { fond, cote }: Pick<Milieu, 'fond' | 'cote'>, { etats }: Couches): NodeMaterial {
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  const rang = vertexColor().b.mul(COUCHES_MAX);
  const chemin = uv().x.mul(CHEMIN_MAX_MM);
  const retard = uv().y.mul(91.7).fract().mul(ECART_S);
  const front = choisir(etats, rang, (e) => e.age).sub(retard).mul(VITESSE);
  const eclat = varying(profil(chemin.sub(front), AVANT_MM, ARRIERE_MM).mul(chemin.div(PORTEE_MM).negate().exp()).mul(front.greaterThan(0).select(float(1), float(0))));
  const presence = varying(mix(float(EFFACE), float(1), choisir(etats, rang, (e) => e.presence)));
  const teinte = varying(teinter(etats, rang).mul(vertexColor().r.mul(0.35).add(0.82)));

  const pixel = pixelA(positionLocal, contexte);
  const rayon = vertexColor().g.mul(RAYON_MAX_MM).max(0.0001);
  const manque = pixel.mul(DEMI_PIXELS).sub(rayon).max(0).add(pixel.mul(eclat.min(1).mul(GONFLEMENT)));
  matiere.positionNode = positionLocal.add(normalLocal.mul(manque)).add(houle(positionLocal, contexte));
  const finesse = varying(rayon.div(rayon.add(pixel.mul(DEMI_PIXELS).sub(rayon).max(0))).max(0.42));

  const vers = positionWorld.sub(cameraPosition).normalize();
  const lumiere = normalView.dot(LUMIERE).mul(0.5).add(0.5).pow(1.7);
  const bord = normalView.dot(positionViewDirection).abs().oneMinus().pow(2.2);
  const membrane = teinte.mul(lumiere.mul(1.05).add(0.2)).add(mix(teinte, vec3(1, 0.8, 0.7), 0.4).mul(bord).mul(0.45));
  matiere.colorNode = mix(membrane, fond(vers), finesse.oneMinus().mul(0.85).max(presence.oneMinus())).add(COULEUR_ONDE.mul(eclat).mul(presence.mul(0.8).add(0.2)).mul(lumiere.mul(0.4).add(bord.mul(0.3)).add(0.22)));
  matiere.maskNode = cote;
  return matiere;
}

// Chaque corps cellulaire est un disque tourné vers le regard, éclairé comme une boule : des dizaines de milliers tiennent sur un téléphone.
export function creerCellules(contexte: Contexte, { cote }: Pick<Milieu, 'cote'>, { etats }: Couches, { nombre, places, couches }: Cellules): Sprite {
  const lieu = instancedBufferAttribute<'vec4'>(new InstancedBufferAttribute(places, 4));
  const rang = instancedBufferAttribute<'float'>(new InstancedBufferAttribute(couches, 1));
  const matiere = new SpriteNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  const rayon = lieu.w.max(pixelA(lieu.xyz, contexte).mul(0.75));
  matiere.positionNode = lieu.xyz.add(houle(lieu.xyz, contexte));
  matiere.scaleNode = rayon.mul(2);

  const hasard = sin(lieu.x.mul(913.1).add(lieu.y.mul(517.7))).mul(437.5).fract();
  const age = choisir(etats, rang, (e) => e.age).sub(hasard.mul(ECART_S));
  const grosse = smoothstep(GROSSE_MM[0], GROSSE_MM[1], lieu.w);
  const eclat = varying(age.greaterThan(0).select(smoothstep(0, 0.12, age).mul(age.div(0.55).negate().exp()), float(0)).mul(grosse));
  const presence = varying(mix(float(EFFACE_CELLULE), float(1), choisir(etats, rang, (e) => e.presence)));
  const teinte = varying(teinter(etats, rang).mul(hasard.mul(0.4).add(0.72)));
  const corps = varying(mix(float(0.42), float(0.74), grosse));

  const p = uv().sub(0.5).mul(2);
  const ecart = p.length();
  const relief = vec3(p, ecart.mul(ecart).oneMinus().max(0).sqrt());
  const lumiere = relief.dot(LUMIERE).mul(0.5).add(0.5).pow(1.5);
  const noyau = smoothstep(0.42, 0.58, p.sub(0.06).length()).oneMinus();
  matiere.colorNode = teinte.mul(lumiere.mul(1.0).add(0.22)).mul(noyau.mul(-0.28).add(1)).add(COULEUR_ONDE.mul(eclat).mul(0.42));
  matiere.opacityNode = smoothstep(0.82, 1, ecart).oneMinus().mul(corps).mul(presence);
  matiere.maskNode = cote;
  const foule = new Sprite(matiere);
  foule.count = nombre;
  foule.frustumCulled = false;
  return foule;
}
