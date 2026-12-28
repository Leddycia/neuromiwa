// Les petites pièces de la transmission : vésicules, molécules, récepteurs. Une seule forme par famille, copiée par la carte graphique.
import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, InstancedBufferAttribute, Mesh, MeshBasicNodeMaterial, Quaternion, Vector3, type Node, type NodeMaterial } from 'three/webgpu';
import { float, instancedBufferAttribute, max, mix, normalLocal, positionGeometry, positionLocal, sin, smoothstep, transformNormalToView, varying, vec3 } from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { creerHasard } from '../cerveau/fibres';
import { COULEUR_ONDE } from '../cerveau/lueur';
import { rangsDe } from './force';
import { DEBOUT, OUVERTURES, placerMolecules, RECEPTEURS, redresser, retardsDe, VESICULES, voieDe } from './lieux';
import { derriereLaCoupe, eclairer, type Milieu, type Reglage } from './matiere';
import { ARRIVEE, JAMAIS, OUVERTURE, RETOUR, RETRAIT, TRAVERSEE, VOIES } from './rythme';
import type { Signaux } from './signaux';

type Reel = Node<'float'>;
type Vecteur = Node<'vec3'>;
export interface Acteurs { readonly mailles: readonly Mesh[]; readonly triangles: number; readonly liberer: () => void }
export interface Presences { readonly vesicules: Reglage; readonly fente: Reglage; readonly recepteurs: Reglage }

export const NOMBRES = { mobile: { vesicules: 90, molecules: 40 }, bureau: { vesicules: VESICULES.length, molecules: 64 } } as const; // molécules : par vésicule ouverte
const RAYON_MOLECULE = 0.0042; // grossies : une vraie molécule serait invisible à côté d'une vésicule
const COULEUR_MOLECULE = vec3(1.15, 0.74, 0.22);
const COULEUR_VESICULE = vec3(0.92, 0.6, 0.3);
const COULEUR_RECEPTEUR = vec3(0.86, 0.26, 0.58);
const DEVANT = 0.03; // µm : une petite pièce entière peut dépasser un peu de la coupe
const PROFONDEUR = 0.11; // µm : d'où vient la vésicule qui prend la place

export const RANGS = rangsDe(RECEPTEURS); // qui paraît d'abord quand la synapse devient plus forte

export const compter = (g: BufferGeometry): number => (g.index?.count ?? g.getAttribute('position').count) / 3;
export const instances = <T extends 'float' | 'vec3' | 'vec4'>(valeurs: readonly number[], taille: number): Node<T> => instancedBufferAttribute<T>(new InstancedBufferAttribute(Float32Array.from(valeurs), taille));
const tourner = (v: Vecteur, q: Node<'vec4'>): Vecteur => v.add(q.xyz.cross(q.xyz.cross(v).add(v.mul(q.w))).mul(2));

// Le fichier compressé garde des nombres entiers et une échelle à part : on les réunit, en micromètres.
export function enMicrons(maille: Mesh): BufferGeometry {
  maille.updateWorldMatrix(true, false);
  const [place, normale] = [maille.geometry.getAttribute('position'), maille.geometry.getAttribute('normal')];
  const point = new Vector3();
  const lire = (attribut: typeof place, transformer: (v: Vector3) => Vector3): Float32BufferAttribute =>
    new Float32BufferAttribute(Array.from({ length: attribut.count }, (_, i) => transformer(point.fromBufferAttribute(attribut, i)).toArray()).flat(), 3);
  const forme = new BufferGeometry();
  forme.setAttribute('position', lire(place, (v) => v.applyMatrix4(maille.matrixWorld)));
  forme.setAttribute('normal', lire(normale, (v) => v.transformDirection(maille.matrixWorld)));
  forme.setIndex(maille.geometry.index);
  return forme;
}

function copier(forme: BufferGeometry, matiere: NodeMaterial, nombre: number): Mesh {
  const maille = new Mesh(forme, matiere);
  maille.count = nombre;
  maille.frustumCulled = false;
  return maille;
}

function creerVesicules(forme: BufferGeometry, nombre: number, { temps, vivant }: Contexte, signaux: Signaux, presence: Reglage, milieu: Milieu): Mesh {
  const hasard = creerHasard(8);
  const tours = Array.from({ length: nombre }, () => new Quaternion(hasard() - 0.5, hasard() - 0.5, hasard() - 0.5, hasard() - 0.5).normalize().toArray()).flat();
  const lieu = instances<'vec3'>(VESICULES.slice(0, nombre).flatMap((v) => v.toArray()), 3);
  const sens = instances<'vec3'>(Array.from({ length: nombre }, (_, i) => (OUVERTURES[i] ?? new Vector3()).toArray()).flat(), 3); // zéro : vésicule en réserve
  const voie = instances<'float'>(Array.from({ length: nombre }, (_, i) => voieDe(i)), 1);
  const tour = instances<'vec4'>(tours, 4);
  const arrimee = voie.greaterThan(-0.5).select(float(1), float(0));
  const age = signaux.ages.reduce<Reel>((choix, a, i) => voie.sub(i).abs().lessThan(0.5).select(a, choix), float(JAMAIS));
  const ouverte = smoothstep(ARRIVEE, ARRIVEE + OUVERTURE, age);
  const revenue = smoothstep(RETOUR[0], RETOUR[1], age);
  // S'ouvrir, c'est se fondre dans la membrane : elle s'aplatit contre elle, puis il n'en reste rien.
  const plate = ouverte.mul(revenue.lessThanEqual(0).select(float(1), float(0)));
  const taille = smoothstep(0.88, 1, plate).oneMinus().mul(ouverte.lessThan(1).select(float(1), smoothstep(0, 0.35, revenue)));
  const corps = tourner(positionLocal, tour);
  const selon = corps.dot(sens);
  const etalee = corps.add(sens.mul(selon.mul(plate.mul(-0.82)))).mul(plate.mul(0.3).add(1));
  const p = lieu.mul(70);
  const agitation = vec3(sin(temps.mul(1.3).add(p.y)), sin(temps.mul(1.1).add(p.z)), sin(temps.mul(1.2).add(p.x))).mul(vivant).mul(mix(float(0.0045), float(0.0008), arrimee));
  const trajet = sens.mul(plate.mul(0.017).sub(revenue.oneMinus().mul(ouverte.greaterThanEqual(1).select(float(PROFONDEUR), float(0)))));
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  const coupee = smoothstep(-DEVANT, -DEVANT * 0.3, derriereLaCoupe(lieu, milieu)); // devant la coupe, elle s'efface sans clignoter
  matiere.positionNode = etalee.mul(taille).mul(coupee).add(lieu).add(trajet).add(agitation);
  const normale = varying(transformNormalToView(tourner(mix(normalLocal, positionGeometry.normalize(), 0.7), tour))).normalize(); // presque une bille : ses facettes ne se voient pas
  const eveil = smoothstep(ARRIVEE - 0.25, ARRIVEE + 0.1, age).mul(smoothstep(ARRIVEE + OUVERTURE, ARRIVEE + OUVERTURE + 0.2, age).oneMinus());
  matiere.colorNode = eclairer(COULEUR_VESICULE.mul(varying(p.x.fract().mul(0.24).add(0.88))), normale, COULEUR_MOLECULE.mul(varying(eveil)).mul(0.55), presence, milieu);
  matiere.maskNode = milieu.cote;
  return copier(forme, matiere, nombre);
}

function creerMolecules(parVesicule: number, { temps, vivant }: Contexte, signaux: Signaux, presence: Reglage, milieu: Milieu): Mesh {
  const molecules = placerMolecules(parVesicule);
  const depart = instances<'vec3'>(molecules.flatMap((m) => m.depart.toArray()), 3);
  const detour = instances<'vec3'>(molecules.flatMap((m) => m.detour.toArray()), 3);
  const arrivee = instances<'vec3'>(molecules.flatMap((m) => m.arrivee.toArray()), 3);
  const [voie, retard] = [instances<'float'>(molecules.map((m) => m.voie), 1), instances<'float'>(molecules.map((m) => m.retard), 1)];
  const age = signaux.ages.reduce<Reel>((choix, a, i) => voie.sub(i).abs().lessThan(0.5).select(a, choix), float(JAMAIS));
  const parti = age.sub(ARRIVEE + OUVERTURE * 0.45).sub(retard);
  const part = parti.div(TRAVERSEE).clamp(0, 1);
  const taille = smoothstep(0, 0.12, parti).mul(smoothstep(RETRAIT[0], RETRAIT[1], age.add(retard)).oneMinus());
  const p = arrivee.mul(310);
  const hesitation = vec3(sin(temps.mul(5.1).add(p.x)), sin(temps.mul(4.3).add(p.z)).mul(0.35), sin(temps.mul(4.7).add(p.y))).mul(0.004).mul(vivant);
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  const avance = part.mul(part.oneMinus().add(1));
  const place = mix(mix(depart, detour, avance), mix(detour, arrivee, avance), avance).add(hesitation); // le long de la fente, qui est courbe
  matiere.positionNode = positionLocal.mul(taille).mul(smoothstep(-0.015, -0.009, derriereLaCoupe(place, milieu))).add(place); // à peine devant la coupe : plus près, elle semblerait dans l’épine
  matiere.colorNode = mix(COULEUR_MOLECULE, milieu.fond(vec3(0, 0, -1)), presence.oneMinus().mul(0.8));
  matiere.maskNode = milieu.cote;
  return copier(new IcosahedronGeometry(RAYON_MOLECULE, 1), matiere, molecules.length);
}

function creerRecepteurs(forme: BufferGeometry, parVesicule: number, signaux: Signaux, presents: Reel, presence: Reglage, milieu: Milieu): Mesh {
  const molecules = placerMolecules(parVesicule);
  const lieu = instances<'vec3'>(RECEPTEURS.flatMap((v) => v.toArray()), 3);
  const tour = instances<'vec4'>(DEBOUT.flatMap((v) => redresser(v).toArray()), 4);
  const retards = instances<'vec3'>(RECEPTEURS.flatMap((r) => retardsDe(r, molecules).map((d) => d ?? JAMAIS)), VOIES);
  // Il s'ouvre quand la première molécule l'atteint, puis se referme.
  const ouvert = varying(signaux.ages.reduce<Reel>((total, a, i) => {
    const depuis = a.sub(ARRIVEE + OUVERTURE * 0.45 + TRAVERSEE * 0.8).sub([retards.x, retards.y, retards.z][i] ?? retards.x);
    return max(total, smoothstep(0, 0.3, depuis).mul(smoothstep(1.1, 2.4, depuis).oneMinus()));
  }, float(0)));
  const rang = instances<'float'>(RANGS, 1);
  const present = smoothstep(rang.sub(1), rang, presents); // il grandit quand la synapse devient assez forte pour lui
  const corps = vec3(positionLocal.x.mul(ouvert.mul(0.24).add(1)), positionLocal.y, positionLocal.z.mul(ouvert.mul(0.24).add(1)));
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  matiere.positionNode = tourner(corps, tour).mul(present).mul(smoothstep(-DEVANT * 0.5, 0, derriereLaCoupe(lieu, milieu))).add(lieu);
  matiere.colorNode = eclairer(COULEUR_RECEPTEUR, varying(transformNormalToView(tourner(normalLocal, tour))).normalize(), COULEUR_ONDE.mul(ouvert).mul(0.5), presence, milieu);
  matiere.maskNode = milieu.cote;
  return copier(forme, matiere, RECEPTEURS.length);
}

export function creerActeurs(contexte: Contexte, vesicule: Mesh, recepteur: Mesh, signaux: Signaux, presents: Reel, presences: Presences, milieu: Milieu): Acteurs {
  const nombres = NOMBRES[contexte.niveau];
  const mailles = [
    creerVesicules(enMicrons(vesicule), nombres.vesicules, contexte, signaux, presences.vesicules, milieu),
    creerMolecules(nombres.molecules, contexte, signaux, presences.fente, milieu),
    creerRecepteurs(enMicrons(recepteur), nombres.molecules, signaux, presents, presences.recepteurs, milieu),
  ];
  return {
    mailles,
    triangles: mailles.reduce((n, m) => n + compter(m.geometry) * m.count, 0),
    liberer: () => { mailles.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); [m.material].flat().forEach((x) => { x.dispose(); }); }); },
  };
}
