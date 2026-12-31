// Échelle 1 : le cerveau entier, ses 23 structures, ses lobes, ses grands faisceaux de fibres, ses grandes artères, et l'entrée dans le tissu.
import { Vector3, type Box3, type Group } from 'three/webgpu';
import { distancePour, telecharger, type Cadre, type Contexte, type DefinitionScene, type Face, type Fidelite, type Presence, type SceneActive, type Vue } from '@neuromiwa/engine';
import { entree } from '../entree';
import { DOSSIER_CERVEAU, FICHIERS_CERVEAU, LOBES, MODELES } from '../fichiers';
import { lireModele } from '../lireModele';
import { rendrePanorama } from '../panorama';
import { decoderArteres, type FichierArteres, type Morceau } from './arteres';
import { chargerImages, creerDecor, type Decor } from './decor';
import { decoderFaisceaux, type Faisceau, type FichierFaisceaux } from './faisceaux';
import { creerFils } from './fils';
import { decoderLobes, ENSEMBLE_LOBES, estUnLobe, type Etiquettes, type FichierLobes } from './lobes';
import { creerOndesSurface, creerOndeTouchee, pointTouche } from './ondes';
import { auFond, champDeVision, decoderProximite, immersion, lieu, lireProximite, LIEUX, MARGE_PAROI_MM, rayonOuverture, rayonPassage, type Carte, type FichierProximite } from './penetration';
import { creerPieces } from './pieces';
import LISTE from './pieces.json';
import { PLACES } from '../places';

const CENTRE = new Vector3(0, 0, 0);
const MARGE = 0.86;
const PLUS_PRES = 0.03;
const FIBRES_VISIBLES_MM = 40;
const PAS_M = 0.005; // un cran de molette, à l'intérieur
const DUREE_SORTIE_MS = 4000; // plus vite, les plis défilent à trois flashs par seconde, la limite
const SENS: Readonly<Record<Exclude<Vue, 'retour'>, Vector3>> = {
  depart: new Vector3(0.9, 0.32, -0.6), entree: new Vector3(0.66, 0.30, -0.69),
  droite: new Vector3(1, 0.12, 0), gauche: new Vector3(-1, 0.12, 0), avant: new Vector3(0, 0.12, -1), dessus: new Vector3(0, 1, 0.01), dessous: new Vector3(0, -1, 0.01),
};
// Certaines artères se comprennent mieux de face et d'un peu plus bas, ou d'en haut : le cervelet cache les postérieures.
const ANGLES: Readonly<Record<string, Vector3>> = {
  arteres: new Vector3(0.34, -0.2, -0.92), 'arteres-cerebrales-anterieures': new Vector3(0.62, -0.08, -0.78),
  'artere-cerebrale-posterieure-gauche': new Vector3(-0.42, 0.78, 0.46), 'artere-cerebrale-posterieure-droite': new Vector3(0.42, 0.78, 0.46),
};
// Un lobe se regarde de son côté, avec presque tout le cerveau autour. Vues du côté droit ; à gauche, en miroir.
const ANGLES_LOBES: Readonly<Record<string, Vector3>> = { frontal: new Vector3(0.74, 0.3, -0.62), parietal: new Vector3(0.66, 0.62, 0.42), temporal: new Vector3(0.97, -0.06, -0.24), occipital: new Vector3(0.6, 0.22, 0.77) };
const VERS_LE_LOBE = 0.3; // part du chemin entre le milieu du cerveau et celui du lobe
const ENTREE: Cadre = { cible: new Vector3(0.010, -0.002, 0.002), sens: SENS.entree, distance: 0.046, duree: 5200 };

const piedDe = (boite: Box3): Vector3 => boite.getCenter(new Vector3()).setY(boite.min.y);

// La forme de chaque fichier est contrôlée par sa fonction de décodage.
async function lireDonnees<Fichier, Lu>(adresse: string, decoder: (fichier: Fichier) => Lu): Promise<Lu> {
  const fichier = await telecharger(adresse);
  return decoder(JSON.parse(await fichier.text()) as Fichier);
}

// Tous les fichiers partent en même temps. Le décor se fabrique pendant que le modèle, le plus lourd, finit d'arriver.
async function preparer(contexte: Contexte): Promise<readonly [Carte, readonly Faisceau[], readonly Morceau[], Etiquettes, Decor, Group]> {
  const modele = lireModele(contexte.adresse(MODELES[contexte.niveau]));
  modele.catch(() => undefined); // si le décor manque aussi, une seule erreur suffit
  const images = chargerImages(contexte);
  const cartes = lireDonnees<FichierProximite, Carte>(contexte.adresse('proximite.json'), decoderProximite);
  const fibres = lireDonnees<FichierFaisceaux, readonly Faisceau[]>(contexte.adresse('faisceaux.json'), decoderFaisceaux);
  const vaisseaux = lireDonnees<FichierArteres, readonly Morceau[]>(contexte.adresse('arteres.json'), decoderArteres);
  const regions = lireDonnees<FichierLobes, Etiquettes>(contexte.adresse(LOBES[contexte.niveau]), decoderLobes);
  const [carte, faisceaux, arteres, lobes, panoramas] = await Promise.all([cartes, fibres, vaisseaux, regions, images]).catch((erreur: unknown) => {
    images.then((pretes) => { pretes.forEach(rendrePanorama); }, () => undefined); // rien ne reste en mémoire d'un chargement manqué
    throw erreur;
  });
  const decor = creerDecor(contexte, carte, panoramas);
  try {
    return [carte, faisceaux, arteres, lobes, decor, await modele];
  } catch (erreur) {
    decor.liberer();
    throw erreur;
  }
}

async function charger(contexte: Contexte): Promise<SceneActive> {
  const { camera } = contexte;
  const [carte, faisceaux, arteres, lobes, decor, modele] = await preparer(contexte);
  const proximite = lireProximite(carte);
  const pieces = creerPieces(contexte, decor, modele, lobes);
  const fils = creerFils(contexte, decor, faisceaux, arteres);
  const boiteDe = (id: string | null): Box3 => fils.boite(id) ?? pieces.boite(id);
  const ondesSurface = creerOndesSurface(proximite);
  const toucher = creerOndeTouchee();
  const demi = (id: string | null): number => boiteDe(id).getSize(new Vector3()).length() / 2;
  const rayon = demi(null);
  const recul = (taille: number, marge = 1): number => distancePour(camera.fov, camera.aspect, taille, marge);
  let choix: string | null = null;
  let presence: Exclude<Presence, 'rien'> = 'tout';
  let vuDeLoin = true; // le cerveau est entier devant le visiteur
  let piedChoisi: Vector3 | null = null; // le bas de la structure choisie : son icône s'y pose sans la cacher

  // Une comparaison ne vise pas une pièce : le cortex et le réseau sont partout. Son icône reste donc devant le modèle pendant qu'il tourne.
  const surLeModele = (id: string, face: Face): Vector3 | null => {
    const place = PLACES.cerveau?.[id]?.[face];
    if (!place) return null;
    const profondeur = Math.max(PLUS_PRES, camera.position.distanceTo(CENTRE)); // à l'intérieur, on peut se trouver au centre même
    const demi = Math.min(profondeur, recul(rayon, MARGE)) * Math.tan((camera.getEffectiveFOV() * Math.PI) / 360) * Math.min(1, camera.aspect);
    return new Vector3(place.x * demi, place.y * demi, -profondeur).applyMatrix4(camera.matrixWorld);
  };

  const cadrerLobe = (id: string): Cadre => {
    const centre = boiteDe(id).getCenter(new Vector3());
    const angle = Object.entries(ANGLES_LOBES).find(([nom]) => id.includes(nom))?.[1] ?? SENS.depart;
    return { cible: centre.clone().multiplyScalar(id === ENSEMBLE_LOBES ? 0 : VERS_LE_LOBE), sens: angle.clone().setX(angle.x * (Math.sign(centre.x) || 1)), distance: recul(rayon, MARGE) };
  };
  // De près, une structure se regarde par son côté du cerveau, avec le contour entier comme repère.
  const cadrerPiece = (id: string): Cadre => {
    const centre = boiteDe(id).getCenter(new Vector3());
    const cote = Math.sign(centre.x) || 1;
    return { cible: centre, sens: ANGLES[id] ?? new Vector3(cote * 0.86, 0.32, -0.45), distance: recul(Math.max(demi(id), rayon * (camera.aspect < 1 ? 0.92 : 0.62))) };
  };
  // Sur téléphone, préparer le cortex pendant la plongée la faisait saccader : il se prépare dès qu'on regarde le cerveau (1,3 Mo).
  // Sur ordinateur, il pèse 3,4 Mo et la plongée est fluide : on attend que le visiteur soit entré.
  const cortexDAvance = contexte.niveau === 'mobile';
  return {
    triangles: pieces.triangles + fils.triangles,
    suivre: () => {
      const distance = proximite(camera.position);
      const { reglages, fibres } = decor;
      vuDeLoin = lieu(distance) === 'crane';
      reglages.rayon.value = rayonOuverture(distance);
      reglages.passage.value = choix ? 0 : rayonPassage(distance);
      reglages.immersion.value = immersion(distance);
      reglages.brume.value = choix ? immersion(distance) : 1;
      fibres.visible = presence === 'tout' && distance < FIBRES_VISIBLES_MM;
      decor.ondes.placer([...ondesSurface(contexte.temps.value, camera.position), toucher.lire(contexte.temps.value)]);
      pieces.situer(auFond(distance));
      return { lieu: lieu(distance), dedans: distance < 0, libre: distance < 0 && !choix, champ: champDeVision(distance, camera.fov, camera.aspect), pret: distance < 0 || cortexDAvance };
    },
    interieur: { distance: (place) => proximite(place) / 1000, marge: MARGE_PAROI_MM / 1000, pas: PAS_M },
    choisir: (id) => { choix = id; piedChoisi = id ? piedDe(boiteDe(id)) : null; pieces.isoler(id); fils.isoler(id); },
    reperer: (id, face) => (id === choix ? piedChoisi : surLeModele(id, face)),
    situer: () => {
      const partie = vuDeLoin ? null : pieces.proche(camera.position);
      return partie ? { place: camera.position, partie } : null;
    },
    couper: decor.couper,
    montrer: (nouvelle) => {
      if (nouvelle === presence) return;
      presence = nouvelle;
      decor.grains.visible = presence === 'tout';
    },
    viser: (ligne) => {
      if (ligne.ray.at(1, new Vector3()).project(camera).x / 2 + 0.5 > decor.part()) { // côté machine, aucune structure : le réseau répond par une onde
        const touche = pointTouche(proximite, ligne.ray.origin, ligne.ray.direction);
        if (touche) toucher.lancer(touche);
        return null;
      }
      const bulle = decor.reglages.rayon.value;
      return fils.viser(ligne.ray) ?? pieces.viser(ligne, bulle, proximite(ligne.ray.at(bulle, new Vector3())), decor.reglages.passage.value);
    },
    cadrer: (vue, id) => {
      if (vue === 'entree') return ENTREE;
      if (id && vue === 'depart') return estUnLobe(id) ? cadrerLobe(id) : cadrerPiece(id);
      const cible = id ? boiteDe(id).getCenter(new Vector3()) : CENTRE;
      const distance = recul(rayon, MARGE);
      if (vue === 'retour') return { cible, distance };
      return { cible, sens: SENS[vue], distance, ...(vue === 'depart' ? { duree: DUREE_SORTIE_MS } : {}) };
    },
    liberer: () => { pieces.liberer(); fils.liberer(); decor.liberer(); },
  };
}

export const cerveau: DefinitionScene = {
  id: 'cerveau',
  echelle: 1,
  metresParUnite: 1,
  dossier: DOSSIER_CERVEAU,
  points: LISTE.map((p) => p.id),
  lieux: LIEUX,
  // La forme extérieure vient de l'IRM. Les contours internes sont calculés à partir d'elle, les faisceaux, les lobes et les artères à partir des images de deux autres personnes.
  fidelite: { ...Object.fromEntries(LISTE.map((p): [string, Fidelite] => [p.id, p.famille === 'externe' ? 'mesure' : 'reconstruit'])), decor: 'schematique' },
  budgets: { mobile: { octets: 2e6, triangles: 213_000 }, bureau: { octets: 4e6, triangles: 371_000 } },
  fichiers: FICHIERS_CERVEAU,
  distances: { min: 0.012, max: 0.75 },
  peutEntrer: true,
  aMiroir: true,
  entree,
  charger,
};
