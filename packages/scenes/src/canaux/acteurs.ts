// Les petites pièces : les lipides de la membrane, les ions des deux côtés, ceux qui traversent, le glutamate, et les atomes du filtre à potassium.
import { Color, IcosahedronGeometry, Mesh, MeshBasicNodeMaterial, type BufferGeometry, type Node, type NodeMaterial, type UniformNode, type Vector3 } from 'three/webgpu';
import { cos, float, mix, normalLocal, positionGeometry, positionLocal, sin, smoothstep, transformNormalToView, varying, vec3 } from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { compter, instances } from '../synapse/acteurs';
import type { Milieu, Reglage } from '../synapse/matiere';
import { ATOMES, CANAUX, PASSAGES, placerAmbiants, placerLipides, placerPassants, POCHES, RAYONS, TETE, type Ion } from './lieux';
import { derriere, eclairer, enCouleur, MEMBRANE_LOIN, QUEUES, TETES, type Plan } from './matiere';
import { GLUTAMATE, REPLACE, type Canal } from './rythme';

type Reel = Node<'float'>;
type Vecteur = Node<'vec3'>;
export interface Etats {
  readonly age: Reglage;
  readonly ecoule: Readonly<Record<Canal, Reglage>>;
  readonly centres: Readonly<Record<Canal, UniformNode<'vec3', Vector3>>>;
  readonly grossi: Reglage; // de loin, les ions sont grossis pour rester visibles ; de près, ils ont leur vraie taille
  readonly presences: Readonly<Record<'sodium' | 'nmda' | 'potassium' | 'filtre' | 'membrane' | 'liquide', Reglage>>;
}
interface Outils { readonly contexte: Contexte; readonly etats: Etats; readonly plan: Plan; readonly milieu: Milieu }

export const COULEURS_IONS: Readonly<Record<Ion, string>> = { sodium: '#ffc98f', potassium: '#cdb6ff', calcium: '#8fe6b4' };
const COULEUR_GLUTAMATE = '#ffd45c';
const COULEURS_ATOMES: Readonly<Record<string, string>> = { C: '#c9c3cf', O: '#ff6a5c', N: '#6f9dff' };
const RAYONS_ATOMES: Readonly<Record<string, number>> = { C: 0.0127, O: 0.0114, N: 0.0116 }; // trois quarts du rayon habituel : les liaisons restent lisibles
const SOMMET: Readonly<Record<Canal, number>> = { sodium: 0.66, nmda: 1.5, potassium: 0.4 }; // hauteur de chaque protéine
const CANAUX_NOMS = ['sodium', 'nmda', 'potassium'] as const;

function copier(forme: BufferGeometry, matiere: NodeMaterial, nombre: number): Mesh {
  const maille = new Mesh(forme, matiere);
  maille.count = nombre;
  maille.frustumCulled = false;
  return maille;
}
const teintes = (codes: readonly string[]): Vecteur => varying(instances<'vec3'>(codes.flatMap((c) => new Color(c).toArray()), 3));
const vecteurs = (points: readonly Vector3[]): Vecteur => instances<'vec3'>(points.flatMap((p) => p.toArray()), 3);
const paquets = (listes: readonly (readonly number[])[]): Node<'vec4'> => instances<'vec4'>(listes.flat(), 4); // quatre nombres par copie : une carte graphique ne lit que huit listes par objet
const nombres = (valeurs: readonly number[]): Reel => instances<'float'>(valeurs, 1);
const vrai = (valeur: Reel): Node<'bool'> => valeur.greaterThan(0.5);
const bille = ({ contexte }: Outils): IcosahedronGeometry => new IcosahedronGeometry(1, contexte.niveau === 'mobile' ? 1 : 2);
const normaleDeBille = (): Vecteur => varying(transformNormalToView(positionGeometry.normalize())).normalize(); // ronde malgré ses facettes
const horizontale = (point: Vecteur, centre: Vecteur): Reel => point.xz.sub(centre.xz).length();
// Du repère de la vue (vers la droite, vers le haut, vers l'œil) à celui de la scène.
const poser = (point: Vecteur, centre: Vecteur, { droite, versOeil }: Plan): Vecteur => centre.add(droite.mul(point.x)).add(vec3(0, point.y, 0)).add(versOeil.mul(point.z));
const courbe = (a: Vecteur, b: Vecteur, c: Vecteur, t: Reel): Vecteur => { // elle longe « b » : l'ion rejoint l'axe avant de le suivre
  const u = t.oneMinus();
  return a.mul(u.mul(u).mul(u)).add(b.mul(u.mul(t).mul(3))).add(c.mul(t.mul(t).mul(t)));
};

function creerLipides(forme: BufferGeometry, outils: Outils): Mesh {
  const { contexte: { temps, vivant, niveau }, etats: { centres, presences }, plan, milieu } = outils;
  const lipides = placerLipides(niveau);
  const lieu = instances<'vec3'>(lipides.flatMap(({ x, z, sens }) => [x, sens * TETE, z]), 3);
  const [sens, tour] = [nombres(lipides.map((l) => l.sens)), nombres(lipides.map((l) => l.tour))];
  const centre = centres.nmda;
  const monde = lieu.add(centre);
  const p = positionLocal.mul(niveau === 'mobile' ? 1.18 : 1.05);
  const debout = vec3(p.x.mul(cos(tour)).sub(p.z.mul(sin(tour))), p.y.mul(sens), p.x.mul(sin(tour)).add(p.z.mul(cos(tour))));
  const queue = p.y.negate().div(0.16).clamp(0, 1); // les queues bougent plus que les têtes : une membrane est un liquide
  const flotte = vec3(sin(temps.mul(1.7).add(tour.mul(5))), sin(temps.mul(1.1).add(tour.mul(9))).mul(0.35), cos(temps.mul(1.4).add(tour.mul(7)))).mul(queue.mul(0.014).add(0.004)).mul(vivant);
  const libre = CANAUX_NOMS.reduce<Reel>((total, c) => total.mul(smoothstep(0.17, 0.24, horizontale(monde, centres[c]))), float(1)); // le passage reste dégagé
  const bord = smoothstep(MEMBRANE_LOIN[0], MEMBRANE_LOIN[1], horizontale(monde, centre));
  const taille = smoothstep(-0.02, 0.02, derriere(lieu, plan)).mul(libre).mul(smoothstep(0.97, 1, bord).oneMinus());
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  matiere.positionNode = debout.add(flotte).mul(taille).add(monde);
  const tete = smoothstep(-0.036, -0.022, positionGeometry.y);
  const teinte = mix(QUEUES, TETES, tete).mul(varying(tour.div(6.283).mul(0.2).add(0.88))).mul(varying(smoothstep(0, 1.6, derriere(lieu, plan)).mul(-0.55).add(1)));
  matiere.colorNode = eclairer(teinte, varying(transformNormalToView(normalLocal.mul(vec3(1, sens, 1)))).normalize(), presences.membrane, milieu, varying(bord));
  matiere.maskNode = milieu.cote;
  return copier(forme, matiere, lipides.length);
}

function creerLiquide(outils: Outils): Mesh {
  const { contexte: { temps, vivant, niveau }, etats: { centres, presences, grossi }, plan, milieu } = outils;
  const ions = placerAmbiants(niveau);
  const [lieu, rayon] = [vecteurs(ions.map((i) => i.place)), nombres(ions.map((i) => RAYONS[i.ion]))];
  const p = lieu.mul(37);
  const derive = vec3(sin(temps.mul(0.31).add(p.y)), sin(temps.mul(0.27).add(p.z)).mul(0.5), sin(temps.mul(0.36).add(p.x))).mul(0.09)
    .add(vec3(sin(temps.mul(3.1).add(p.z)), sin(temps.mul(3.7).add(p.x)), sin(temps.mul(2.9).add(p.y))).mul(0.012)).mul(vivant);
  const place = lieu.add(derive);
  const monde = place.add(centres.nmda);
  const libre = CANAUX_NOMS.reduce<Reel>((total, c) => total.mul(smoothstep(CANAUX[c].rayon + 0.02, CANAUX[c].rayon + 0.12, horizontale(monde, centres[c])).max(smoothstep(SOMMET[c], SOMMET[c] + 0.1, place.y)).max(smoothstep(-0.45, -0.36, place.y).oneMinus())), float(1)); // jamais dans une protéine
  const taille = smoothstep(-0.03, 0.03, derriere(place, plan)).mul(libre).mul(smoothstep(0.24, 0.29, place.y.abs()));
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  matiere.positionNode = positionLocal.mul(rayon).mul(grossi).mul(taille).add(monde);
  const recul = varying(smoothstep(0.2, 2, derriere(place, plan)));
  matiere.colorNode = eclairer(teintes(ions.map((i) => COULEURS_IONS[i.ion])), normaleDeBille(), presences.liquide, milieu, recul.mul(0.75));
  matiere.maskNode = milieu.cote;
  return copier(bille(outils), matiere, ions.length);
}

function creerPassants(canal: Canal, outils: Outils): Mesh {
  const { contexte: { temps, vivant }, etats: { age, ecoule, centres, presences, grossi }, plan, milieu } = outils;
  const { approche, seuil, entree, sortie, fin, vitesse, eloigne } = PASSAGES[canal];
  const passants = placerPassants(canal);
  const [depuis, jusque, moment] = [paquets(passants.map((i) => [...i.de.toArray(), RAYONS[i.ion]])), paquets(passants.map((i) => [...i.vers.toArray(), i.attente])), paquets(passants.map((i) => [i.depart, Number(i.reste), Number(i.dejaLa), 0]))];
  const [de, rayon, vers, attente, depart] = [depuis.xyz, depuis.w, jusque.xyz, jusque.w, moment.x];
  const t = ecoule[canal].max(attente).sub(depart);
  const duree = Math.abs(sortie - entree) / vitesse;
  const axe = (y: number): Vecteur => vec3(0, y, 0);
  const [a, b, c] = [t.div(approche).clamp(0, 1), t.sub(approche).div(duree).clamp(0, 1), t.sub(approche + duree).div(eloigne).clamp(0, 1)];
  const chemin = t.lessThan(approche).select(courbe(de, axe(seuil), axe(entree), a), t.lessThan(approche + duree).select(mix(axe(entree), axe(sortie), b), courbe(axe(sortie), axe(fin), vers, c)));
  const large = a.oneMinus().max(c).mul(0.014).add(0.0016); // dans le passage, il ne peut presque plus bouger
  const p = de.mul(91);
  const agite = vec3(sin(temps.mul(4.3).add(p.y)), sin(temps.mul(3.9).add(p.z)), sin(temps.mul(4.7).add(p.x))).mul(large).mul(vivant);
  // Une fois passé, il s'efface loin du passage, et un autre paraît au départ. Dans le filtre, l'échange tombe juste : rien ne s'efface.
  const part = vrai(moment.y).select(float(1), smoothstep(REPLACE - 0.6, REPLACE - 0.05, age).oneMinus());
  const vient = vrai(moment.z).select(float(1), smoothstep(REPLACE, REPLACE + 0.5, age));
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  const taille = age.lessThan(REPLACE).select(part, vient);
  matiere.positionNode = positionLocal.mul(rayon).mul(mix(float(1), grossi, a.oneMinus().max(c).mul(0.5).add(0.5))).mul(taille).add(poser(chemin.add(agite), centres[canal], plan));
  const presence = canal === 'potassium' ? presences.potassium.max(presences.filtre) : presences[canal];
  matiere.colorNode = eclairer(teintes(passants.map((i) => COULEURS_IONS[i.ion])).mul(1.4), normaleDeBille(), presence, milieu);
  matiere.maskNode = milieu.cote;
  return copier(bille(outils), matiere, passants.length);
}

// Le glutamate se fixe sur les deux côtés du récepteur, dans des poches relevées ; son trajet est dessiné, et il passe devant la coupe pour rester visible.
function creerGlutamate(outils: Outils): Mesh {
  const { contexte: { temps, vivant }, etats: { age, centres, presences }, plan, milieu } = outils;
  const cote = nombres(POCHES.map((_, i) => (i === 0 ? -1 : 1)));
  const [ecart, hauteur] = [nombres(POCHES.map((p) => p.ecart)), nombres(POCHES.map((p) => p.hauteur))];
  const arrive = smoothstep(GLUTAMATE[0], GLUTAMATE[1], age);
  const place = vec3(cote.mul(ecart.add(arrive.oneMinus().mul(0.55))), hauteur.add(arrive.oneMinus().mul(0.5)), 0.03);
  const agite = vec3(sin(temps.mul(3.3).add(cote)), sin(temps.mul(4.1)), 0).mul(arrive.oneMinus().mul(0.02).add(0.002)).mul(vivant);
  const taille = smoothstep(GLUTAMATE[0] - 0.5, GLUTAMATE[0], age).mul(smoothstep(REPLACE - 0.7, REPLACE, age).oneMinus());
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  matiere.positionNode = positionLocal.mul(vec3(0.045, 0.028, 0.028)).mul(taille).add(poser(place.add(agite), centres.nmda, plan));
  matiere.colorNode = eclairer(enCouleur(COULEUR_GLUTAMATE), normaleDeBille(), presences.nmda, milieu);
  matiere.maskNode = milieu.cote;
  return copier(bille(outils), matiere, POCHES.length);
}

// Les atomes du filtre, à leur place mesurée. Ceux qui cacheraient les ions s'effacent : on voit toujours deux côtés du filtre, comme sur les planches des biologistes.
function creerAtomes(outils: Outils): Mesh {
  const { etats: { centres, presences }, plan, milieu } = outils;
  const [lieu, rayon] = [vecteurs(ATOMES.map((a) => a.place)), nombres(ATOMES.map((a) => RAYONS_ATOMES[a.element] ?? 0.012))];
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  matiere.positionNode = positionLocal.mul(rayon).mul(smoothstep(-0.0165, -0.0155, derriere(lieu, plan))).add(lieu).add(centres.potassium);
  const recul = varying(smoothstep(0, 0.1, derriere(lieu, plan)).mul(-0.45).add(1));
  matiere.colorNode = eclairer(teintes(ATOMES.map((a) => COULEURS_ATOMES[a.element] ?? '#ffffff')).mul(recul), normaleDeBille(), presences.filtre.max(presences.potassium), milieu); // ils font partie du canal : ils restent nets quand on le regarde
  matiere.maskNode = milieu.cote;
  return copier(bille(outils), matiere, ATOMES.length);
}

export interface Acteurs { readonly mailles: readonly Mesh[]; readonly triangles: number; readonly liberer: () => void }
export function creerActeurs(lipide: BufferGeometry, contexte: Contexte, etats: Etats, plan: Plan, milieu: Milieu): Acteurs {
  const outils: Outils = { contexte, etats, plan, milieu };
  const mailles = [creerLipides(lipide, outils), creerLiquide(outils), ...CANAUX_NOMS.map((c) => creerPassants(c, outils)), creerGlutamate(outils), creerAtomes(outils)];
  return {
    mailles,
    triangles: mailles.reduce((n, m) => n + compter(m.geometry) * m.count, 0),
    liberer: () => { mailles.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); [m.material].flat().forEach((x) => { x.dispose(); }); }); },
  };
}
