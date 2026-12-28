// L'aspect des molécules : la vraie surface des protéines, coupée par le plan de leurs trois axes. La tranche est pleine, et le passage s'y voit.
import { Color, DoubleSide, MeshBasicNodeMaterial, type Node, type NodeMaterial, type UniformNode, type Vector3 } from 'three/webgpu';
import { color, float, frontFacing, mix, normalView, positionLocal, positionViewDirection, positionWorld, sin, smoothstep, uv, vec3, vertexColor } from 'three/tsl';
import { versLeFond, type Milieu, type Reglage } from '../synapse/matiere';

type Reel = Node<'float'>;
type Vecteur = Node<'vec3'>;
type Direction = UniformNode<'vec3', Vector3>;
export interface Plan { readonly droite: Direction; readonly versOeil: Direction }

const LUMIERE = vec3(-0.48, 0.62, 0.62);
export const MEMBRANE_LOIN = [1.3, 1.95] as const; // l'extrait s'arrête là, le tissu le recouvre avant
export const enCouleur = (code: string): Vecteur => { const { r, g, b } = new Color(code); return vec3(r, g, b); };
export const derriere = (point: Vecteur, { versOeil }: Plan): Reel => point.dot(versOeil).negate(); // depuis l'axe ; négatif devant la coupe

// « loin » : de 0 à 1, la pièce se perd dans le tissu qui est derrière elle.
export function eclairer(base: Vecteur, normale: Vecteur, presence: Reel, { fond }: Milieu, loin: Reel = float(0)): Vecteur {
  const lumiere = normale.dot(LUMIERE).mul(0.5).add(0.5).pow(1.6);
  const bord = normale.dot(positionViewDirection).abs().oneMinus();
  return mix(base.mul(lumiere.mul(1.05).add(0.14)).add(base.mul(bord.pow(2.6)).mul(0.5)), fond(versLeFond()), presence.oneMinus().mul(0.82).max(loin));
}

export interface Aspect {
  readonly couleur: string;
  readonly voisine: string; // la nuance des autres sous-unités
  readonly centre: Direction; // son axe, au milieu de la membrane
  readonly echelle: number; // le fichier compressé garde des nombres entiers : une échelle et une origine à part
  readonly origine: Vector3;
  readonly porte: readonly [number, number]; // déplacement de la porte, fermée puis ouverte ; vers l'axe si négatif
  readonly ouvert: Reel;
  readonly presence: Reglage;
  readonly fenetre?: { readonly hauteur: number; readonly demi: number }; // on y voit les atomes du filtre à la place de la surface
}
export function creerProteine({ couleur, voisine, centre, echelle, origine, porte, ouvert, presence, fenetre }: Aspect, plan: Plan, milieu: Milieu): NodeMaterial {
  const matiere = new MeshBasicNodeMaterial({ fog: false, side: DoubleSide });
  const place = positionLocal.mul(echelle).add(vec3(origine.x, origine.y, origine.z));
  const versDehors = vec3(place.x, 0, place.z);
  const rayon = versDehors.length().max(0.001);
  const pas = mix(float(porte[0]), float(porte[1]), ouvert).mul(uv().x).max(rayon.sub(0.01).max(0).negate()); // la porte se ferme sur l'axe sans le dépasser
  matiere.positionNode = positionLocal.add(versDehors.div(rayon).mul(pas.div(echelle)));
  const ici = positionWorld.sub(centre);
  const profondeur = derriere(ici, plan);
  const base = mix(enCouleur(couleur), enCouleur(voisine), vertexColor().r);
  const surface = eclairer(base.mul(vertexColor().g.mul(0.62).add(0.42)), normalView, presence, milieu);
  // La tranche : pleine, un peu grenue, plus sombre en profondeur.
  const grain = sin(ici.x.mul(61)).mul(sin(ici.y.mul(73))).mul(sin(ici.z.mul(67))).mul(0.05).add(1);
  const tranche = mix(base.mul(0.62).mul(grain).mul(smoothstep(0, 0.45, profondeur).mul(-0.66).add(1)), milieu.fond(versLeFond()), presence.oneMinus().mul(0.82));
  matiere.colorNode = frontFacing.select(surface, tranche);
  const visible = milieu.cote.and(profondeur.greaterThan(0));
  if (!fenetre) matiere.maskNode = visible;
  else {
    const [x, y] = [ici.dot(plan.droite).div(fenetre.demi), ici.y.sub(fenetre.hauteur).div(fenetre.demi)];
    matiere.maskNode = visible.and(x.mul(x).add(y.mul(y)).greaterThan(1).or(profondeur.greaterThan(fenetre.demi)));
  }
  return matiere;
}
export const TETES = color('#e8cf9f');
export const QUEUES = color('#8a6446');
