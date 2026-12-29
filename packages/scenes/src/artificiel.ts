// L'aspect commun des pièces artificielles, du neurone à la synapse : des boules et des liens réguliers, bleutés, où passent des valeurs. Illustration.
import { BufferAttribute, BufferGeometry, IcosahedronGeometry, LineCurve3, Mesh, MeshBasicNodeMaterial, Quaternion, TubeGeometry, Vector3, type Node } from 'three/webgpu';
import { attribute, float, normalLocal, normalView, positionLocal, positionViewDirection, smoothstep, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COULEUR_ONDE } from './cerveau/lueur';

type Reel = Node<'float'>;
const LUMIERE = vec3(-0.48, 0.62, 0.62);

// Chaque sommet porte trois nombres. « u » : place sur le trajet, de 0 au départ à 1 à l'arrivée ; puis le poids ; puis le rôle de la pièce.
export function marquer(forme: BufferGeometry, u: number, poids: number, role: number): BufferGeometry {
  const valeurs = new Float32Array(forme.getAttribute('position').count * 3);
  for (let i = 0; i < valeurs.length; i += 3) { valeurs[i] = u; valeurs[i + 1] = poids; valeurs[i + 2] = role; }
  forme.setAttribute('trajet', new BufferAttribute(valeurs, 3));
  return forme;
}
// Un réseau compte plus de cent pièces. Chacune est une copie de ces deux modèles, calculée sur les nombres eux-mêmes : une à une, avec les outils de three.js, elles arrêtaient l'image pendant la plongée.
const AXE = new Vector3(0, 0, 1);
interface Modele { readonly places: Float32Array; readonly normales: Float32Array; readonly uv: Float32Array }
const lireNombres = (forme: BufferGeometry): Modele => ({ places: forme.getAttribute('position').array as Float32Array, normales: forme.getAttribute('normal').array as Float32Array, uv: forme.getAttribute('uv').array as Float32Array });
const BOULE = lireNombres(new IcosahedronGeometry(1, 3));
const TUBE = lireNombres(new TubeGeometry(new LineCurve3(new Vector3(), AXE), 24, 1, 7).toNonIndexed()); // une unité de long, une unité de rayon
const formeDe = ({ places, normales, uv }: Modele): BufferGeometry =>
  new BufferGeometry().setAttribute('position', new BufferAttribute(places, 3)).setAttribute('normal', new BufferAttribute(normales, 3)).setAttribute('uv', new BufferAttribute(uv, 2));

export function boule({ x, y, z }: Vector3, rayon: number, u: number, poids: number, role: number): BufferGeometry {
  const places = new Float32Array(BOULE.places.length);
  for (let i = 0; i < places.length; i += 3) {
    places[i] = x + (BOULE.places[i] ?? 0) * rayon;
    places[i + 1] = y + (BOULE.places[i + 1] ?? 0) * rayon;
    places[i + 2] = z + (BOULE.places[i + 2] ?? 0) * rayon;
  }
  return marquer(formeDe({ places, normales: BOULE.normales.slice(), uv: BOULE.uv.slice() }), u, poids, role);
}

export interface Lien { readonly de: Vector3; readonly a: Vector3; readonly rayon: number; readonly poids: number; readonly role: number }
export function lien({ de, a, rayon, poids, role }: Lien): BufferGeometry {
  const long = a.clone().sub(de);
  const tour = new Quaternion().setFromUnitVectors(AXE, long.clone().normalize());
  const [cote, haut] = [new Vector3(1, 0, 0).applyQuaternion(tour), new Vector3(0, 1, 0).applyQuaternion(tour)];
  const forme = marquer(formeDe({ places: new Float32Array(TUBE.places.length), normales: new Float32Array(TUBE.places.length), uv: TUBE.uv.slice() }), 0, poids, role);
  const [places, normales, trajets] = ['position', 'normal', 'trajet'].map((nom) => forme.getAttribute(nom).array) as [Float32Array, Float32Array, Float32Array];
  for (let i = 0; i < places.length; i += 3) {
    const n = TUBE.normales[i] ?? 0; // le modèle a un rayon de 1 : sa normale dit aussi où est le sommet autour de l'axe
    const m = TUBE.normales[i + 1] ?? 0;
    const u = TUBE.places[i + 2] ?? 0;
    const x = cote.x * n + haut.x * m;
    const y = cote.y * n + haut.y * m;
    const z = cote.z * n + haut.z * m;
    normales[i] = x;
    normales[i + 1] = y;
    normales[i + 2] = z;
    places[i] = de.x + x * rayon + long.x * u;
    places[i + 1] = de.y + y * rayon + long.y * u;
    places[i + 2] = de.z + z * rayon + long.z * u;
    trajets[i] = u;
  }
  return forme;
}

export const trajet = (): Node<'vec3'> => attribute<'vec3'>('trajet', 'vec3');
export const seul = (role: number): Reel => trajet().z.sub(role).abs().lessThan(0.5).select(float(1), float(0));
export const cloche = (x: Reel, large: number): Reel => x.div(large).mul(x.div(large)).negate().exp();

export interface Artificiel { readonly forme: Mesh; readonly triangles: number; readonly liberer: () => void }
// « eclat » : la valeur qui passe. « lisses » : les pièces sans bagues. « teinte » : la couleur de cette valeur. « gonfle » : de combien une pièce grossit, le long de ses normales.
export function assembler(morceaux: readonly BufferGeometry[], eclat: Reel, lisses: Reel, cote: Node<'bool'>, { teinte = COULEUR_ONDE, gonfle }: { readonly teinte?: Node<'vec3'>; readonly gonfle?: Reel } = {}): Artificiel {
  const geometrie = mergeGeometries([...morceaux]);
  morceaux.forEach((m) => { m.dispose(); });
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  const [ici, bord, relief] = [trajet(), normalView.dot(positionViewDirection).abs().oneMinus(), normalView.dot(LUMIERE).mul(0.5).add(0.5)];
  // Des bagues régulières : ici, l'information est découpée en pas, jamais continue.
  const bagues = smoothstep(0.32, 0.4, ici.x.mul(26).fract().sub(0.5).abs()).mul(lisses.oneMinus()).mul(ici.x.mul(ici.x.oneMinus()).greaterThan(0.004).select(float(1), float(0)));
  matiere.colorNode = vec3(0.03, 0.13, 0.26).mul(relief.pow(1.6).add(0.12)).mul(ici.y.mul(0.9).add(0.5)).add(vec3(0.12, 0.46, 0.8).mul(bord.pow(3)).mul(0.6)).add(vec3(0.04, 0.2, 0.32).mul(bagues)).add(teinte.mul(eclat));
  if (gonfle) matiere.positionNode = positionLocal.add(normalLocal.mul(gonfle));
  matiere.maskNode = cote;
  const forme = new Mesh(geometrie, matiere);
  forme.visible = false; // miroir fermé : la face machine ne coûte rien
  return { forme, triangles: geometrie.getAttribute('position').count / 3, liberer: () => { forme.removeFromParent(); geometrie.dispose(); matiere.dispose(); } };
}
