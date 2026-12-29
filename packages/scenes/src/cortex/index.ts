// Échelle 3 : un vrai fragment de cortex humain, de la surface à la substance blanche. Ses cellules, ses couches, et 104 neurones retracés. Ici, une unité vaut un millimètre.
import { Mesh, Vector3, type Object3D } from 'three/webgpu';
import { distancePour, telecharger, type Cadre, type Contexte, type DefinitionScene, type Fidelite, type SceneActive } from '@neuromiwa/engine';
import { lireModele } from '../lireModele';
import { creerDecor } from '../synapse/decor';
import { coucheTouchee, lireCellules, milieux, type FichierCellules } from './cellules';
import { creerMachine, ETAGES, placeNoeud } from './machine';
import { creerCellules, creerCouches, creerMatiereNeurones } from './matiere';
import LISTE from './pieces.json';

const SENS = new Vector3(0.3, 0.07, 1); // presque de face : on voit les couches, et un peu l'épaisseur du fragment
const [DEMI_HAUTEUR, DEMI_LARGEUR] = [1.86, 1.12]; // mm
const RAYON_COUCHE = 0.78; // de près, on voit encore les couches voisines
const FICHIERS = { mobile: ['cortex-leger.glb', 'cellules-leger.json'], bureau: ['cortex-fin.glb', 'cellules-fin.json'] } as const;
const PORTE = 3; // on plonge vers un neurone de la couche 3 : le neurone de la vue suivante vient aussi du dessus du cortex
const COMPARAISON = { id: 'couche', rang: 4, ecart: 0.62 } as const; // à côté du nom de la couche, sans le cacher
const rangDe = (id: string | null): number | null => { const i = LISTE.findIndex((p) => p.id === id); return i < 0 ? null : i + 1; };
const estMaille = (o: Object3D): o is Mesh => o instanceof Mesh;

async function charger(contexte: Contexte): Promise<SceneActive> {
  const { scene, camera, niveau, temps, vivant } = contexte;
  const [modele, liste] = FICHIERS[niveau];
  const [decor, groupe, cellules] = await reunir(contexte, modele, liste);
  const couches = creerCouches(LISTE.map((p) => p.couleur));
  const matiere = creerMatiereNeurones(contexte, decor.milieu, couches);
  const foule = creerCellules(contexte, decor.milieu, couches, cellules);
  const machine = creerMachine(contexte, decor.milieu.cote.not());
  const mailles: Mesh[] = [];
  groupe.traverse((o) => { if (estMaille(o)) mailles.push(o); });
  mailles.forEach((m) => { m.material = matiere; m.frustumCulled = false; });
  scene.add(groupe, foule, machine.forme);
  const lieux = milieux(cellules).map(({ x, y, z }) => new Vector3(x, y, z));
  const lieuDe = (rang: number): Vector3 => lieux[rang - 1]?.clone() ?? new Vector3();
  const triangles = mailles.reduce((n, m) => n + (m.geometry.index?.count ?? 0) / 3, 0) + cellules.nombre * 2 + machine.triangles;
  const recul = (rayon: number): number => distancePour(camera.fov, camera.aspect, rayon);
  return {
    triangles,
    suivre: () => {
      couches.suivre(temps.value, vivant.value > 0);
      return { lieu: 'couches', dedans: false, pret: true };
    },
    porte: () => lieuDe(PORTE),
    choisir: (id) => { couches.isoler(rangDe(id)); },
    reperer: (id, face) => {
      const rang = rangDe(id);
      if (rang !== null) return lieuDe(rang);
      if (id !== COMPARAISON.id) return null;
      return face === 'machine' ? placeNoeud(Math.floor(ETAGES.length / 2), 0) : lieuDe(COMPARAISON.rang).setX(COMPARAISON.ecart);
    },
    couper: (part) => { decor.couper(part); machine.forme.visible = part < 1; },
    viser: ({ ray }) => {
      if (ray.at(1, new Vector3()).project(camera).x / 2 + 0.5 > decor.part()) return null;
      const rang = coucheTouchee(cellules, ray.origin, ray.direction);
      return rang === null ? null : LISTE[rang - 1]?.id ?? null;
    },
    cadrer: (vue, id): Cadre => {
      const rang = rangDe(id);
      if (rang !== null && vue === 'depart') return { cible: lieuDe(rang), sens: SENS, distance: recul(RAYON_COUCHE) };
      const general = { cible: new Vector3(), distance: recul(camera.aspect < 1 ? Math.max(DEMI_HAUTEUR * camera.aspect, DEMI_LARGEUR) : DEMI_HAUTEUR) };
      return vue === 'retour' ? general : { ...general, sens: SENS };
    },
    liberer: () => {
      machine.liberer();
      [groupe, foule].forEach((o) => { o.removeFromParent(); });
      mailles.forEach((m) => { m.geometry.dispose(); });
      matiere.dispose();
      foule.material.dispose();
      decor.liberer();
    },
  };
}

// Tout part en même temps. Si un fichier manque, le décor est rendu : rien ne reste en mémoire d'un chargement manqué.
async function reunir(contexte: Contexte, modele: string, liste: string) {
  const fichiers = Promise.all([
    lireModele(contexte.adresse(modele)),
    telecharger(contexte.adresse(liste)).then(async (f) => lireCellules(JSON.parse(await f.text()) as FichierCellules)),
  ]);
  fichiers.catch(() => undefined); // si le décor manque aussi, une seule erreur suffit
  const decor = await creerDecor(contexte);
  try {
    const [groupe, cellules] = await fichiers;
    return [decor, groupe, cellules] as const;
  } catch (erreur) {
    decor.liberer();
    throw erreur;
  }
}

export const cortex: DefinitionScene = {
  id: 'cortex',
  echelle: 3,
  metresParUnite: 1e-3,
  dossier: 'cortex-v1',
  points: LISTE.map((p) => p.id),
  lieux: ['couches'],
  fidelite: { ...Object.fromEntries(LISTE.map((p): [string, Fidelite] => [p.id, p.fidelite as Fidelite])), decor: 'schematique' },
  budgets: { mobile: { octets: 2.6e6, triangles: 250_000 }, bureau: { octets: 6e6, triangles: 600_000 } },
  fichiers: {
    mobile: [...FICHIERS.mobile, '../cerveau-v2/tissu-2k.webp', '../cerveau-v2/machine-2k.webp'],
    bureau: [...FICHIERS.bureau, '../cerveau-v2/tissu-4k.webp', '../cerveau-v2/machine-4k.webp'],
  },
  distances: { min: 0.16, max: 14 },
  portee: 30,
  balancement: 0.75, // le fragment est mince : la vue va et vient devant ses faces, sans jamais le montrer longtemps par la tranche
  peutEntrer: false,
  aMiroir: true,
  charger,
};
