// Échelle 5 : une synapse humaine. L'impulsion s'arrête, des molécules traversent la fente, l'autre neurone répond. Ici, une unité vaut un micromètre.
import { Vector3 } from 'three/webgpu';
import { distancePour, type Cadre, type Contexte, type DefinitionScene, type Fidelite, type SceneActive } from '@neuromiwa/engine';
import { creerDecor } from './decor';
import { lireForce } from './force';
import { creerForce } from './forceVivante';
import { hauteurVisee } from './hauteur';
import { creerMachine, SORTIE } from './machine';
import { chargerModele, type Partie } from './modele';
import LISTE from './pieces.json';
import { LIEUX } from './rythme';
import { creerSignaux } from './signaux';

const SENS = new Vector3(0, 0.07, -1); // de ce côté, le bouton est en haut, l'épine en bas, et la fente se voit de profil
const RAYON_VU = 0.33; // µm : le contact, les vésicules proches et la tête de l'épine
// Où regarder pour voir chaque partie, et d'où. Ces points sont sur le plan de coupe, vu de face.
const CADRES: Readonly<Record<Partie, { readonly cible: Vector3; readonly rayon: number; readonly sens: Vector3 }>> = {
  bouton: { cible: new Vector3(0.05, 0.3, -0.06), rayon: 0.5, sens: SENS },
  vesicules: { cible: new Vector3(-0.02, 0.1, -0.05), rayon: 0.17, sens: SENS },
  fente: { cible: new Vector3(0.09, 0.0, -0.06), rayon: 0.1, sens: new Vector3(0.05, 0.06, -1) },
  recepteurs: { cible: new Vector3(-0.09, -0.02, -0.06), rayon: 0.11, sens: new Vector3(-0.1, 0.14, -1) },
  epine: { cible: new Vector3(0, -0.3, -0.06), rayon: 0.5, sens: SENS },
};
const GLISSEMENT = 0.31; // le poids suit la ligne du miroir : il reste entier du côté machine, à gauche de la carte
const FICHIERS = { mobile: 'synapse-leger.glb', bureau: 'synapse-fin.glb' } as const;
// Les deux faces d'une comparaison : une partie de la vraie synapse, et ce qui lui répond dans le calcul.
const COMPARAISONS: Readonly<Record<string, { readonly cerveau: Partie; readonly machine: Vector3 }>> = {
  synapse: { cerveau: 'fente', machine: new Vector3() }, // le poids
  plasticite: { cerveau: 'epine', machine: SORTIE },
};
const estPartie = (id: string | null): id is Partie => id !== null && id in CADRES;

async function charger(contexte: Contexte): Promise<SceneActive> {
  const { scene, camera, hauteur, niveau, temps } = contexte;
  const force = creerForce(contexte);
  const signaux = creerSignaux(contexte, force.reponse);
  const decor = await creerDecor(contexte);
  const modele = await chargerModele(contexte, signaux, force.recepteurs, decor.milieu, FICHIERS[niveau]).catch((erreur: unknown) => {
    decor.liberer(); // rien ne reste en mémoire d'un chargement manqué
    throw erreur;
  });
  const machine = creerMachine(contexte, decor.milieu.cote.not(), force.poids);
  scene.add(modele.groupe, machine.forme);
  const versLaDroite = new Vector3();
  const viser = (aspect: number): { readonly aspect: number; readonly point: Vector3 } => ({ aspect, point: new Vector3(0, hauteurVisee(aspect, hauteur()), -0.05) });
  let vise = viser(camera.aspect);
  const centre = (): Vector3 => {
    if (vise.aspect !== camera.aspect) vise = viser(camera.aspect); // un nouveau point : le moteur compare avec l'ancien quand l'écran tourne
    return vise.point;
  };
  const placerMachine = (): void => {
    const largeur = 2 * camera.position.distanceTo(centre()) * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    versLaDroite.setFromMatrixColumn(camera.matrixWorld, 0);
    machine.forme.position.copy(centre()).addScaledVector(versLaDroite, largeur * GLISSEMENT * decor.part());
  };
  const recul = (rayon: number): number => distancePour(camera.fov, camera.aspect, rayon);
  return {
    triangles: modele.triangles + machine.triangles,
    suivre: () => {
      signaux.suivre(temps.value);
      force.suivre(temps.value);
      camera.getWorldDirection(decor.milieu.regard.value).negate(); // la coupe reste face au visiteur
      placerMachine();
      return { lieu: signaux.lieu(temps.value), dedans: false, pret: true };
    },
    porte: () => CADRES.recepteurs.cible, // un récepteur est un canal : on plonge vers lui
    agir: () => { signaux.envoyer(temps.value); },
    regler: (reglage) => { force.regler(lireForce(reglage)); },
    choisir: modele.isoler,
    reperer: (id, face) => {
      if (estPartie(id)) return CADRES[id].cible;
      const paire = COMPARAISONS[id];
      return paire ? (face === 'machine' ? paire.machine.clone().add(machine.forme.position) : CADRES[paire.cerveau].cible) : null;
    },
    couper: (part) => { decor.couper(part); machine.forme.visible = part < 1; },
    viser: (ligne) => (ligne.ray.at(1, new Vector3()).project(camera).x / 2 + 0.5 > decor.part() ? null : modele.viser(ligne)),
    cadrer: (vue, id): Cadre => {
      if (estPartie(id) && vue === 'depart') return { cible: CADRES[id].cible, sens: CADRES[id].sens, distance: recul(CADRES[id].rayon) };
      const general = { cible: centre(), distance: recul(RAYON_VU) };
      return vue === 'retour' ? general : { ...general, sens: SENS };
    },
    liberer: () => { machine.liberer(); modele.liberer(); decor.liberer(); },
  };
}

export const synapse: DefinitionScene = {
  id: 'synapse',
  echelle: 5,
  metresParUnite: 1e-6,
  dossier: 'synapse-v1',
  points: LISTE.map((p) => p.id),
  lieux: LIEUX,
  fidelite: { ...Object.fromEntries(LISTE.map((p): [string, Fidelite] => [p.id, p.fidelite as Fidelite])), decor: 'reconstruit' },
  budgets: { mobile: { octets: 1.6e6, triangles: 200_000 }, bureau: { octets: 4.5e6, triangles: 560_000 } },
  fichiers: {
    mobile: [FICHIERS.mobile, '../cerveau-v2/tissu-2k.webp', '../cerveau-v2/machine-2k.webp'],
    bureau: [FICHIERS.bureau, '../cerveau-v2/tissu-4k.webp', '../cerveau-v2/machine-4k.webp'],
  },
  distances: { min: 0.12, max: 3.2 }, // sur un écran étroit, voir le bouton en entier demande 2,8
  portee: 9, // µm : de loin, sur un écran étroit, le fond du bouton doit rester visible
  peutEntrer: false,
  aMiroir: true,
  charger,
};
