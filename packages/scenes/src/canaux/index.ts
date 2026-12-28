// Échelle 6 : les molécules. Trois vraies protéines dans la membrane d'un neurone, les ions qui les traversent, et les atomes du filtre à potassium. Ici, une unité vaut dix nanomètres.
import { Vector3 } from 'three/webgpu';
import { distancePour, type Cadre, type Contexte, type DefinitionScene, type Fidelite, type SceneActive } from '@neuromiwa/engine';
import { creerDecor } from '../synapse/decor';
import { creerMachine, MILIEU } from './machine';
import { chargerModele, HAUTEUR_FILTRE, type Partie } from './modele';
import LISTE from './pieces.json';
import { CANAUX } from './lieux';
import { LIEUX } from './rythme';

const SENS = new Vector3(0.34, 0.2, -1); // un peu d'en haut : on voit la tranche et le dessus de la membrane
const CENTRE = { ecart: -0.1, hauteur: 0.42, etroit: -0.4 }; // sur la ligne des canaux ; au-dessus du milieu de la membrane, sauf sur un écran étroit : la scène monte, le texte d'explication s'affiche dessous
const [HAUT_VU, LARGE_VU] = [1.22, 1.9]; // les trois canaux et leurs ions
const CADRES: Readonly<Record<Partie, { readonly ecart: number; readonly hauteur: number; readonly rayon: number; readonly sens: Vector3 }>> = {
  sodium: { ecart: CANAUX.sodium.ecart, hauteur: 0.12, rayon: 0.72, sens: SENS },
  nmda: { ecart: CANAUX.nmda.ecart, hauteur: 0.56, rayon: 1.05, sens: SENS },
  potassium: { ecart: CANAUX.potassium.ecart, hauteur: 0.04, rayon: 0.62, sens: SENS },
  filtre: { ecart: CANAUX.potassium.ecart, hauteur: HAUTEUR_FILTRE, rayon: 0.125, sens: new Vector3(0.34, 0.06, -1) },
  membrane: { ecart: 0.53, hauteur: 0, rayon: 0.46, // entre deux canaux
    sens: new Vector3(0.34, 0.34, -1) },
};
const GLISSEMENT = 0.31; // le transistor suit la ligne du miroir
const FICHIERS = { mobile: 'canaux-leger.glb', bureau: 'canaux-fin.glb' } as const;
const COMPARAISONS: Readonly<Record<string, Partie>> = { transistor: 'sodium' };
const estPartie = (id: string | null): id is Partie => id !== null && id in CADRES;

async function charger(contexte: Contexte): Promise<SceneActive> {
  const { scene, camera, niveau, temps, vivant } = contexte;
  const decor = await creerDecor(contexte);
  const modele = await chargerModele(contexte, decor.milieu, FICHIERS[niveau]).catch((erreur: unknown) => {
    decor.liberer(); // rien ne reste en mémoire d'un chargement manqué
    throw erreur;
  });
  const machine = creerMachine(contexte, decor.milieu.cote.not());
  scene.add(modele.groupe, machine.forme);
  const { plateau } = modele;
  plateau.pivoter(CENTRE.ecart);
  const versCamera = new Vector3();
  const surLeCote = new Vector3();
  const placeDe = (partie: Partie): Vector3 => plateau.point(CADRES[partie].ecart).setY(CADRES[partie].hauteur);
  const centre = (): Vector3 => plateau.point(CENTRE.ecart).setY(camera.aspect < 1 ? CENTRE.etroit : CENTRE.hauteur);
  const recul = (rayon: number): number => distancePour(camera.fov, camera.aspect, rayon);
  const reculGeneral = (): number => recul(camera.aspect < 1 ? LARGE_VU : Math.max(HAUT_VU, LARGE_VU / camera.aspect));
  const placerMachine = (): void => {
    const largeur = 2 * camera.position.distanceTo(centre()) * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    surLeCote.setFromMatrixColumn(camera.matrixWorld, 0);
    machine.forme.position.copy(centre()).addScaledVector(surLeCote, largeur * GLISSEMENT * decor.part());
    machine.forme.scale.setScalar(Math.min(1, largeur * 0.3)); // sur un écran étroit, il tient dans sa moitié
  };
  return {
    triangles: modele.triangles + machine.triangles,
    suivre: () => {
      camera.getWorldDirection(versCamera).negate();
      modele.suivre(temps.value, vivant.value > 0, versCamera.multiplyScalar(camera.position.distanceTo(centre())));
      placerMachine();
      return { lieu: modele.lieu(temps.value), dedans: false };
    },
    agir: () => { modele.envoyer(temps.value); },
    choisir: (id) => {
      plateau.pivoter(estPartie(id) ? CADRES[id].ecart : CENTRE.ecart); // le point regardé reste en place, les autres canaux tournent autour
      modele.isoler(id);
    },
    reperer: (id, face) => {
      if (estPartie(id)) return placeDe(id);
      const partie = COMPARAISONS[id];
      return partie ? (face === 'machine' ? MILIEU.clone().multiplyScalar(machine.forme.scale.x).add(machine.forme.position) : placeDe(partie)) : null;
    },
    couper: (part) => { decor.couper(part); machine.forme.visible = part < 1; },
    viser: (ligne) => (ligne.ray.at(1, new Vector3()).project(camera).x / 2 + 0.5 > decor.part() ? null : modele.viser(ligne)),
    cadrer: (vue, id): Cadre => {
      if (estPartie(id) && vue === 'depart') return { cible: placeDe(id), sens: CADRES[id].sens, distance: recul(CADRES[id].rayon) };
      const general = { cible: centre(), distance: reculGeneral() };
      return vue === 'retour' ? general : { ...general, sens: SENS };
    },
    liberer: () => { machine.liberer(); modele.liberer(); decor.liberer(); },
  };
}

export const canaux: DefinitionScene = {
  id: 'canaux',
  echelle: 6,
  metresParUnite: 1e-8,
  dossier: 'canaux-v1',
  points: LISTE.map((p) => p.id),
  lieux: LIEUX,
  fidelite: { ...Object.fromEntries(LISTE.map((p): [string, Fidelite] => [p.id, p.fidelite as Fidelite])), decor: 'reconstruit' },
  budgets: { mobile: { octets: 1.7e6, triangles: 230_000 }, bureau: { octets: 5e6, triangles: 900_000 } },
  fichiers: {
    mobile: [FICHIERS.mobile, '../cerveau-v2/tissu-2k.webp', '../cerveau-v2/machine-2k.webp'],
    bureau: [FICHIERS.bureau, '../cerveau-v2/tissu-4k.webp', '../cerveau-v2/machine-4k.webp'],
  },
  distances: { min: 0.22, max: 15 }, // sur un écran étroit, voir les trois canaux en demande 13
  portee: 30,
  peutEntrer: false,
  aMiroir: true,
  charger,
};
