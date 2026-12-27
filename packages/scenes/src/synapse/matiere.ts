// L'aspect d'une synapse, vue en coupe : le plan de coupe suit la caméra et passe près du contact. On voit dans les deux cellules, comme sur une planche d'anatomie.
import { Color, DoubleSide, MeshBasicNodeMaterial, type Node, type NodeMaterial, type UniformNode, type Vector3 } from 'three/webgpu';
import { cameraPosition, color, float, frontFacing, instanceIndex, mix, normalLocal, normalView, positionLocal, positionViewDirection, positionWorld, sin, smoothstep, uv, vec3, vertexColor } from 'three/tsl';
import { COULEUR_ONDE } from '../cerveau/lueur';

type Reel = Node<'float'>;
type Vecteur = Node<'vec3'>;
export type Reglage = UniformNode<'float', number>;
export interface Milieu {
  readonly fond: (direction: Vecteur) => Vecteur; // ce que l'on voit au loin dans cette direction
  readonly cote: Node<'bool'>; // vrai du côté cerveau du miroir
  readonly regard: UniformNode<'vec3', Vector3>; // du milieu de la synapse vers la caméra
}
export interface Aspect {
  readonly membrane: string;
  readonly interieur: string;
  readonly eclat: Reel; // le signal électrique
  readonly presence: Reel; // 1 : bien visible, 0 : fondu dans le tissu
  readonly echelle: number; // taille d'une unité du modèle, en µm
  readonly dense?: boolean; // la couche de protéines sous la membrane, au contact
}

export const COUPE = 0.09; // µm : le plan de coupe passe devant le milieu du contact
const MEMBRANE = 0.008; // µm : à peine épaissie, pour rester visible
const DENSE = 0.024;
const LUMIERE = vec3(-0.48, 0.62, 0.62);
const [LOIN_MIN, LOIN_MAX] = [0.85, 1.32]; // µm : l'extrait s'arrête là, le tissu le recouvre avant
const teinte = (code: string): Vecteur => { const { r, g, b } = new Color(code); return vec3(r, g, b); };
// Un grain irrégulier fait de quelques ondes croisées. Le bruit tout prêt de three.js retardait l'ouverture de dix secondes sans WebGPU.
function marbrer(finesse: number): Reel {
  const p = positionWorld.mul(finesse);
  const tordu = p.add(sin(p.yzx.mul(1.31)).mul(1.6)).add(sin(p.zxy.mul(0.57)).mul(2.1));
  return sin(tordu.x).mul(sin(tordu.y)).add(sin(tordu.y.mul(1.7)).mul(sin(tordu.z)));
}
const relief = (): Reel => normalView.dot(LUMIERE).mul(0.5).add(0.5);
const bordure = (): Reel => normalView.dot(positionViewDirection).abs().oneMinus();
export const versLeFond = (): Vecteur => positionWorld.sub(cameraPosition).normalize();
const lointain = (): Reel => smoothstep(LOIN_MIN, LOIN_MAX, positionWorld.length());
// Distance derrière le plan de coupe ; négative devant lui, où rien n'est dessiné.
export const derriereLaCoupe = (point: Vecteur, { regard }: Milieu): Reel => float(COUPE).sub(point.dot(regard));

// Une cellule est dessinée en couches emboîtées, d'un seul coup : sa membrane, puis son contenu, décalé vers l'intérieur. Ce que la coupe découvre se peint comme une tranche pleine.
export const couchesDe = ({ dense = false }: Pick<Aspect, 'dense'>): number => (dense ? 3 : 2);
export function creerCellule({ membrane, interieur, eclat, presence, echelle, dense = false }: Aspect, milieu: Milieu): NodeMaterial {
  const matiere = new MeshBasicNodeMaterial({ fog: false, side: DoubleSide });
  const [couche, zone] = [instanceIndex.toFloat(), uv().y];
  const decalage = couche.min(1).mul(MEMBRANE).add(couche.sub(1).max(0).mul(zone.mul(DENSE).add(0.001)));
  matiere.positionNode = positionLocal.sub(normalLocal.mul(decalage.div(echelle)));
  const rang = couche.toVarying();
  const [lumiere, bord, profondeur] = [relief().pow(1.5), bordure(), derriereLaCoupe(positionWorld, milieu)];
  const grain = marbrer(11).mul(0.05).add(marbrer(97).mul(0.05)).add(1);
  const [paroi, dedans] = [teinte(membrane), teinte(interieur)];
  // Dehors : la surface de la cellule, éclairée de côté.
  const dehors = paroi.mul(vertexColor().r.mul(0.3).add(0.72)).mul(vertexColor().g.mul(0.5).add(0.62)).mul(grain).mul(lumiere.mul(0.92).add(0.1)).add(paroi.mul(bord.pow(2.6)).mul(0.3)).mul(zone.mul(smoothstep(0, 0.16, profondeur)).mul(-0.62).add(1)); // la fente s'assombrit en s'enfonçant
  // Tranche : la membrane, la couche dense s'il y en a une, puis l'intérieur, plus sombre au loin.
  const contenu = dedans.mul(smoothstep(0, 0.9, profondeur).mul(-0.6).add(1.12)).mul(lumiere.mul(0.34).add(0.82)).mul(grain);
  const trait = paroi.mul(1.12).mul(smoothstep(0, 0.5, profondeur).mul(-0.55).add(1));
  const sombre = dedans.mul(vec3(0.34, 0.24, 0.36));
  // Où est l'œil ? De dos, dans la couche que l'on voit ; de face, dans celle d'avant. -1 : hors de la cellule.
  const lieu = rang.sub(frontFacing.select(float(1), float(0)));
  const tranche = lieu.lessThan(0.5).select(trait, dense ? lieu.lessThan(1.5).select(mix(contenu, sombre, zone.mul(0.9)), contenu) : contenu);
  const [horsCellule, dansLeContenu] = [lieu.lessThan(-0.5), lieu.greaterThan(0.5)];
  const teint = horsCellule.select(dehors, tranche);
  const loin = horsCellule.select(milieu.fond(versLeFond()), dedans.mul(0.3)); // une paroi vue de l'intérieur se perd dans la cellule, jamais dans le tissu
  const voile = lointain().max(presence.oneMinus().mul(0.8));
  // Le signal court sur la membrane ; l'intérieur s'éclaire à peine.
  const force = eclat.mul(lointain().oneMinus()).mul(presence.mul(0.7).add(0.3));
  const onde = COULEUR_ONDE.mul(lumiere.mul(0.4).add(0.62));
  const base = mix(teint, loin, voile);
  matiere.colorNode = dansLeContenu.select(base.add(onde.mul(force).mul(0.18)), mix(base, onde, force.mul(horsCellule.select(float(0.62), float(1))).clamp(0, 1)));
  matiere.maskNode = milieu.cote.and(profondeur.greaterThan(0));
  return matiere;
}

// Les cellules voisines : elles referment le tissu derrière la synapse, jamais devant.
export function creerVoisinage(milieu: Milieu): NodeMaterial {
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  const derriere = smoothstep(0.12, 0.5, positionWorld.dot(milieu.regard).negate());
  const base = color('#8d5560').mul(vertexColor().r.mul(0.5).add(0.6));
  const surface = base.mul(relief().pow(1.5).mul(0.62).add(0.1)).add(base.mul(bordure().pow(2.5)).mul(0.5));
  const loin = smoothstep(0.75, 1.55, positionWorld.length());
  matiere.colorNode = mix(surface, milieu.fond(versLeFond()), loin.max(derriere.oneMinus()).max(0.42));
  matiere.maskNode = milieu.cote.and(derriere.greaterThan(0.02));
  return matiere;
}

// Une petite pièce pleine, avec sa lumière propre.
export function eclairer(base: Vecteur, normale: Vecteur, lueur: Vecteur, presence: Reel, { fond, regard }: Milieu): Vecteur {
  const recul = smoothstep(0.05, 0.75, positionWorld.dot(regard).negate()).mul(-0.62).add(1); // plus sombre au fond de la cellule
  const lumiere = normale.dot(LUMIERE).mul(0.5).add(0.5).pow(1.7);
  const bord = normale.dot(positionViewDirection).abs().oneMinus();
  return mix(base.mul(lumiere.mul(1.05).add(0.1)).add(base.mul(bord.pow(2.4)).mul(0.55)).mul(recul), fond(versLeFond()), presence.oneMinus().mul(0.82)).add(lueur);
}
