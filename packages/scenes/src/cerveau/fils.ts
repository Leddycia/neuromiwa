// Ce qui parcourt le cerveau : faisceaux de fibres et grandes artères. Invisibles dans le cerveau entier, ils paraissent quand on les choisit.
// Une seule forme et une seule matière pour les deux : un programme graphique de plus coûterait une image bloquée sur un téléphone.
import { Box3, BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicNodeMaterial, Vector3, type Ray } from 'three/webgpu';
import { attribute, cameraPosition, float, mix, positionLocal, positionWorld, step, uniform, varying, vec3 } from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { creerTubes, ENSEMBLE, rangDe, type Morceau } from './arteres';
import type { Decor } from './decor';
import { creerRubans, PERIODE_S, type Faisceau } from './faisceaux';
import { COULEUR_ONDE, profil } from './lueur';
import LISTE from './pieces.json';

const RAYON_FIBRE = 0.0003; // plus épais qu'un vrai axone, qui serait invisible à cette échelle
const VITESSE = 0.04; // mètres par seconde, à l'écran : très ralentie
const PRES_DU_DOIGT = 0.003; // un toucher à moins de 3 mm désigne
const COTES = { mobile: 6, bureau: 10 } as const; // d'un tube d'artère
const ENTRE_BATTEMENTS = 0.09; // mètres : à cette vitesse, un battement toutes les deux secondes
const GONFLE = 0.12; // l'artère s'élargit un peu au passage du battement
const COULEUR_BATTEMENT = vec3(1.6, 0.72, 0.42);
const LUMIERE = vec3(0.25, 0.93, 0.27);
const EFFACEE = 0.28; // clarté des artères autour de celle qu'on a choisie

export interface Amas { readonly places: readonly number[]; readonly sens: readonly number[]; readonly reperes: readonly number[]; readonly index: readonly number[] }
export interface Tranche { readonly debut: number; readonly nombre: number }
export interface Fils {
  readonly triangles: number;
  readonly isoler: (id: string | null) => void;
  readonly viser: (rayon: Ray) => string | null;
  readonly boite: (id: string | null) => Box3 | null;
  readonly liberer: () => void;
}
interface Fil { readonly tranche: Tranche; readonly boite: Box3; readonly cadre: Box3; readonly tube: 0 | 1; readonly rang: number }

const COULEURS: ReadonlyMap<string, string> = new Map(LISTE.map((p) => [p.id, p.couleur]));

// Tout tient dans une seule forme : on n'en dessine qu'une tranche, et rien ne part vers la carte graphique au moment du choix.
export function reunir(amas: readonly Amas[]): { readonly forme: BufferGeometry; readonly debuts: readonly number[] } {
  const debuts: number[] = [];
  const index: number[] = [];
  let sommets = 0;
  for (const un of amas) {
    debuts.push(index.length);
    for (const i of un.index) index.push(i + sommets);
    sommets += un.places.length / 3;
  }
  const forme = new BufferGeometry();
  forme.setAttribute('position', new Float32BufferAttribute(amas.flatMap((a) => a.places), 3));
  forme.setAttribute('sens', new Float32BufferAttribute(amas.flatMap((a) => a.sens), 3)); // direction de la fibre, ou dehors de l'artère
  forme.setAttribute('reperes', new Float32BufferAttribute(amas.flatMap((a) => a.reperes), 4)); // bord, épaisseur ou rayon, chemin, départ de l'onde ou rang de l'artère
  forme.setIndex(index);
  return { forme, debuts };
}

const creerReglages = () => ({ couleur: uniform(new Color()), centre: uniform(new Vector3()), etendue: uniform(1), tube: uniform(0), rang: uniform(-1) });

function creerMatiere({ temps, vivant }: Contexte, decor: Decor, { couleur, centre, etendue, tube, rang }: ReturnType<typeof creerReglages>): MeshBasicNodeMaterial {
  const matiere = new MeshBasicNodeMaterial({ fog: false });
  const [reperes, sens] = [attribute<'vec4'>('reperes', 'vec4'), attribute<'vec3'>('sens', 'vec3')];
  const [bord, epaisseur, chemin, depart] = [reperes.x, reperes.y, reperes.z, reperes.w];
  const course = temps.sub(depart).div(PERIODE_S).fract().mul(PERIODE_S * VITESSE);
  const battement = chemin.sub(temps.mul(VITESSE)).div(ENTRE_BATTEMENTS).add(0.5).fract().sub(0.5).mul(ENTRE_BATTEMENTS);
  const onde = profil(mix(chemin.sub(course), battement, tube), mix(0.002, 0.005, tube), mix(0.009, 0.014, tube)).mul(vivant);
  const enTravers = sens.cross(cameraPosition.sub(positionLocal).normalize());
  const travers = enTravers.div(enTravers.length().max(1e-5)); // jamais de division par zéro : une artère peut faire face à la caméra
  matiere.positionNode = positionLocal.add(mix(travers.mul(bord).mul(epaisseur).mul(RAYON_FIBRE), sens.mul(epaisseur).mul(onde).mul(GONFLE), tube));
  // Le ruban est éclairé comme un tube : clair au milieu, sombre sur les bords, un peu plus clair au-dessus.
  const versOeil = cameraPosition.sub(positionWorld).normalize();
  const cote = varying(mix(travers, sens, tube)).normalize();
  const milieu = float(1).sub(bord.mul(bord)).max(0).sqrt();
  const coeur = mix(milieu, cote.dot(versOeil).max(0), tube);
  const normale = mix(cote.mul(bord).add(versOeil.mul(milieu)), cote, tube);
  const jour = normale.dot(LUMIERE).mul(0.5).add(0.5).mul(0.75).add(coeur.mul(0.5));
  const reflet = normale.dot(LUMIERE.add(versOeil).normalize()).max(0).pow(36).mul(0.3).mul(tube);
  // Le fond est plus sombre : l'ensemble garde son épaisseur.
  const devant = positionWorld.sub(centre).dot(versOeil).div(etendue).add(0.5).clamp(0, 1).mul(0.55).add(0.5);
  const autour = step(0.5, depart.sub(rang).abs()).mul(step(0, rang)).mul(tube);
  const visible = onde.mul(autour.oneMinus()); // autour de l'artère choisie, les autres ne battent pas : le regard reste sur elle
  const lueur = mix(COULEUR_ONDE, COULEUR_BATTEMENT, tube).mul(visible).mul(coeur.mul(0.6).add(0.4));
  matiere.colorNode = couleur.mul(jour).mul(devant).mul(visible.mul(0.7).oneMinus()).mul(mix(1, 1.25, tube)).add(reflet).add(lueur).mul(mix(1, EFFACEE, autour));
  matiere.maskNode = decor.chair;
  return matiere;
}

const boiteAutour = (points: readonly Vector3[]): Box3 => new Box3().setFromPoints([...points]);

function decrire(faisceaux: readonly Faisceau[], arteres: readonly Morceau[], cotes: number): { readonly forme: BufferGeometry; readonly fils: ReadonlyMap<string, Fil> } {
  const [rubans, tubes] = [creerRubans(faisceaux), creerTubes(arteres, cotes)];
  const { forme, debuts: [, debut = 0] } = reunir([rubans.amas, tubes.amas]);
  const tout = boiteAutour(arteres.flatMap((m) => m.places));
  const desFaisceaux = faisceaux.map(({ id, fibres }): [string, Fil] => {
    const boite = boiteAutour(fibres.flat());
    return [id, { tranche: rubans.tranches.get(id) ?? { debut: 0, nombre: 0 }, boite, cadre: boite, tube: 0, rang: -1 }];
  });
  // Une artère se montre avec tout son arbre, plus sombre autour d'elle : seule, on ne verrait plus d'où vient le sang.
  const desArteres = [...new Set(arteres.map((m) => m.id))].map((id): [string, Fil] => [id, {
    tranche: { debut, nombre: tubes.tranche.nombre }, cadre: tout, tube: 1,
    ...(id === ENSEMBLE ? { boite: tout, rang: -1 } : { boite: boiteAutour(arteres.filter((m) => m.id === id).flatMap((m) => m.places)), rang: rangDe(id) }),
  }]);
  return { forme, fils: new Map([...desFaisceaux, ...desArteres]) };
}

// L'artère touchée la plus proche de la caméra.
function arterePres(arteres: readonly Morceau[], rayon: Ray): string | null {
  let [trouvee, plusPres]: [string | null, number] = [null, Infinity];
  for (const { id, places, rayons } of arteres) {
    places.forEach((point, k) => {
      const loin = point.distanceTo(rayon.origin);
      if (k > 0 && loin < plusPres && rayon.distanceSqToSegment(places[k - 1] ?? point, point) < ((rayons[k] ?? 0) + PRES_DU_DOIGT / 2) ** 2) [trouvee, plusPres] = [id, loin];
    });
  }
  return trouvee;
}

export function creerFils(contexte: Contexte, decor: Decor, faisceaux: readonly Faisceau[], arteres: readonly Morceau[]): Fils {
  const { forme, fils } = decrire(faisceaux, arteres, COTES[contexte.niveau]);
  const reglages = creerReglages();
  const matiere = creerMatiere(contexte, decor, reglages);
  const maille = new Mesh(forme, matiere);
  maille.frustumCulled = false;
  let choix: string | null = null;
  let prepare = false;
  // Sans choix, la maille garde une taille nulle jusqu'à la première image : elle est préparée avec le reste sans se voir, et le premier choix ne bloque rien.
  const montrer = (): void => { maille.visible = choix !== null || !prepare; maille.scale.setScalar(choix === null ? 0 : 1); };
  maille.onAfterRender = () => { if (!prepare) { prepare = true; montrer(); } };
  montrer();
  contexte.scene.add(maille);
  return {
    triangles: (forme.index?.count ?? 0) / 3,
    isoler: (id) => {
      const fil = fils.get(id ?? '');
      choix = fil ? id : null;
      montrer();
      if (!fil) return;
      forme.setDrawRange(fil.tranche.debut, fil.tranche.nombre);
      reglages.couleur.value.set(COULEURS.get(id ?? '') ?? '#fff');
      fil.cadre.getCenter(reglages.centre.value);
      reglages.etendue.value = fil.cadre.min.distanceTo(fil.cadre.max);
      reglages.tube.value = fil.tube;
      reglages.rang.value = fil.rang;
    },
    viser: (rayon) => {
      if (fils.get(choix ?? '')?.tube === 1) return arterePres(arteres, rayon);
      const fibres = faisceaux.find((f) => f.id === choix)?.fibres ?? [];
      const touche = fibres.some((fibre) => fibre.some((point, k) => k > 0 && rayon.distanceSqToSegment(fibre[k - 1] ?? point, point) < PRES_DU_DOIGT ** 2));
      return touche ? choix : null;
    },
    boite: (id) => fils.get(id ?? '')?.boite.clone() ?? null,
    liberer: () => { maille.removeFromParent(); forme.dispose(); matiere.dispose(); },
  };
}
