// L'aspect commun des pièces artificielles, du neurone à la synapse : des boules et des liens réguliers, bleutés, où passent des valeurs. Illustration.
import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, LineCurve3, Mesh, MeshBasicNodeMaterial, TubeGeometry, Vector3, type Node } from 'three/webgpu';
import { attribute, float, normalView, positionViewDirection, smoothstep, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COULEUR_ONDE } from './cerveau/lueur';

type Reel = Node<'float'>;
const LUMIERE = vec3(-0.48, 0.62, 0.62);

// Chaque sommet porte trois nombres. « u » : place sur le trajet, de 0 au départ à 1 à l'arrivée ; puis le poids ; puis le rôle de la pièce.
export function marquer(forme: BufferGeometry, u: number, poids: number, role: number): BufferGeometry {
  const nombre = forme.getAttribute('position').count;
  forme.setAttribute('trajet', new Float32BufferAttribute(Array.from({ length: nombre }, () => [u, poids, role]).flat(), 3));
  return forme;
}
export const boule = (place: Vector3, rayon: number, u: number, poids: number, role: number): BufferGeometry =>
  marquer(new IcosahedronGeometry(rayon, 3).translate(place.x, place.y, place.z), u, poids, role);

export interface Lien { readonly de: Vector3; readonly a: Vector3; readonly rayon: number; readonly poids: number; readonly role: number }
export function lien({ de, a, rayon, poids, role }: Lien): BufferGeometry {
  const [longs, cotes] = [24, 7];
  const forme = marquer(new TubeGeometry(new LineCurve3(de, a), longs, rayon, cotes).toNonIndexed(), 0, poids, role);
  const [place, trajet, axe, point] = [forme.getAttribute('position'), forme.getAttribute('trajet'), a.clone().sub(de), new Vector3()];
  for (let i = 0; i < place.count; i += 1) trajet.setX(i, point.fromBufferAttribute(place, i).sub(de).dot(axe) / axe.lengthSq());
  return forme;
}

export const trajet = (): Node<'vec3'> => attribute<'vec3'>('trajet', 'vec3');
export const seul = (role: number): Reel => trajet().z.sub(role).abs().lessThan(0.5).select(float(1), float(0));
export const cloche = (x: Reel, large: number): Reel => x.div(large).mul(x.div(large)).negate().exp();

export interface Artificiel { readonly forme: Mesh; readonly triangles: number; readonly liberer: () => void }
// « eclat » : la valeur qui passe. « lisses » : les pièces sans bagues.
export function assembler(morceaux: readonly BufferGeometry[], eclat: Reel, lisses: Reel, cote: Node<'bool'>): Artificiel {
  const geometrie = mergeGeometries([...morceaux]);
  morceaux.forEach((m) => { m.dispose(); });
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  const [ici, bord, relief] = [trajet(), normalView.dot(positionViewDirection).abs().oneMinus(), normalView.dot(LUMIERE).mul(0.5).add(0.5)];
  // Des bagues régulières : ici, l'information est découpée en pas, jamais continue.
  const bagues = smoothstep(0.32, 0.4, ici.x.mul(26).fract().sub(0.5).abs()).mul(lisses.oneMinus()).mul(ici.x.mul(ici.x.oneMinus()).greaterThan(0.004).select(float(1), float(0)));
  matiere.colorNode = vec3(0.03, 0.13, 0.26).mul(relief.pow(1.6).add(0.12)).mul(ici.y.mul(0.9).add(0.5)).add(vec3(0.12, 0.46, 0.8).mul(bord.pow(3)).mul(0.6)).add(vec3(0.04, 0.2, 0.32).mul(bagues)).add(COULEUR_ONDE.mul(eclat));
  matiere.maskNode = cote;
  const forme = new Mesh(geometrie, matiere);
  forme.visible = false; // miroir fermé : la face machine ne coûte rien
  return { forme, triangles: geometrie.getAttribute('position').count / 3, liberer: () => { forme.removeFromParent(); geometrie.dispose(); matiere.dispose(); } };
}
