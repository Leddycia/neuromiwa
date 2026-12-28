// Charge les trois protéines, pose leurs matières, place les petites pièces autour, et sait ce que l'on touche.
import { Group, Mesh, Vector3, type Object3D, type Raycaster } from 'three/webgpu';
import { uniform } from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { lireModele } from '../lireModele';
import { enMicrons } from '../synapse/acteurs';
import type { Milieu } from '../synapse/matiere';
import { creerActeurs, type Etats } from './acteurs';
import { DEMI_MEMBRANE, SITES } from './lieux';
import { creerProteine, MEMBRANE_LOIN, type Aspect, type Plan } from './matiere';
import LISTE from './pieces.json';
import { creerPlateau, type Plateau } from './plateau';
import { creerRythme, ecoule, JAMAIS, ouverture, type Canal, type Lieu } from './rythme';

export type Partie = Canal | 'filtre' | 'membrane';
export interface Modele {
  readonly groupe: Group;
  readonly triangles: number;
  readonly plateau: Plateau;
  readonly suivre: (instant: number, anime: boolean, versCamera: Vector3) => void;
  readonly envoyer: (instant: number) => void;
  readonly lieu: (instant: number) => Lieu;
  readonly viser: (ligne: Raycaster) => Partie | null;
  readonly isoler: (partie: string | null) => void;
  readonly liberer: () => void;
}
const NOMS = ['sodium', 'nmda', 'potassium'] as const satisfies readonly Canal[];
const COULEURS = Object.fromEntries(LISTE.map((p) => [p.id, p.couleur])) as Readonly<Record<Partie, string>>;
const VOISINES: Readonly<Record<Canal, string>> = { sodium: '#a65a4e', nmda: '#b987d6', potassium: '#7f9be0' };
// La forme relevée est celle d'un passage ouvert pour le potassium, presque fermé pour les deux autres. L'autre position est dessinée.
const PORTES: Readonly<Record<Canal, Aspect['porte']>> = { sodium: [-0.02, 0.03], nmda: [-0.012, 0.03], potassium: [-0.055, 0] };
export const HAUTEUR_FILTRE = ((SITES[0] ?? 0) + (SITES[3] ?? 0)) / 2;
const FENETRE = { hauteur: HAUTEUR_FILTRE, demi: 0.098 };
const EFFACE = 0.2;
const AUTOUR = 0.55; // la protéine autour de ses propres atomes
const [PRES, LOIN] = [0.6, 3.4]; // distances de la caméra entre lesquelles les ions grossissent
const GROSSI = 2.3;

function trouver(racine: Object3D, nom: string): Mesh {
  const objet = racine.getObjectByName(nom);
  const maille = objet instanceof Mesh ? objet : objet?.children.find((e): e is Mesh => e instanceof Mesh);
  if (!maille) throw new Error(`Pièce absente des canaux : ${nom}`);
  return maille as Mesh;
}

export async function chargerModele(contexte: Contexte, milieu: Milieu, fichier: string): Promise<Modele> {
  const source = await lireModele(contexte.adresse(fichier));
  source.updateMatrixWorld(true);
  const plateau = creerPlateau();
  const rythme = creerRythme();
  const plan: Plan = { droite: uniform(plateau.droite), versOeil: uniform(plateau.versOeil) };
  const parCanal = <T>(creer: (canal: Canal) => T): Readonly<Record<Canal, T>> => ({ sodium: creer('sodium'), nmda: creer('nmda'), potassium: creer('potassium') });
  const presences = { sodium: uniform(1), nmda: uniform(1), potassium: uniform(1), filtre: uniform(1), membrane: uniform(1), liquide: uniform(1) };
  const etats: Etats = { age: uniform(JAMAIS), ecoule: parCanal(() => uniform(0)), centres: parCanal((c) => uniform(plateau.place(c))), grossi: uniform(1), presences };
  const ouverts = parCanal(() => uniform(0));

  const groupe = new Group();
  const proteines = NOMS.map((nom) => {
    const maille = trouver(source, nom);
    const [origine, echelle] = [maille.getWorldPosition(new Vector3()), maille.getWorldScale(new Vector3()).x];
    maille.material = creerProteine({
      couleur: COULEURS[nom], voisine: VOISINES[nom], centre: etats.centres[nom], echelle, origine, porte: PORTES[nom], ouvert: ouverts[nom], presence: presences[nom], ...(nom === 'potassium' ? { fenetre: FENETRE } : {}),
    }, plan, milieu);
    maille.position.copy(origine);
    maille.quaternion.identity();
    maille.scale.setScalar(echelle);
    maille.frustumCulled = false;
    const support = new Group(); // il porte la protéine à sa place, sans la tourner
    support.add(maille);
    groupe.add(support);
    return { nom, maille, support };
  });
  const lipide = trouver(source, 'lipide');
  const acteurs = creerActeurs(enMicrons(lipide), contexte, etats, plan, milieu);
  lipide.geometry.dispose();
  groupe.add(...acteurs.mailles);

  const visible = (point: Vector3, nom: Canal): boolean => point.clone().sub(plateau.place(nom)).dot(plateau.versOeil) < 0;
  // Où le regard traverse la coupe : c'est là que se voient le filtre et la tranche de la membrane.
  const surLaCoupe = ({ ray }: Raycaster): Vector3 | null => {
    const avance = plateau.place('nmda').sub(ray.origin).dot(plateau.versOeil) / ray.direction.dot(plateau.versOeil);
    return avance > 0 && Number.isFinite(avance) ? ray.at(avance, new Vector3()) : null;
  };
  return {
    groupe, plateau,
    triangles: proteines.reduce((n, { maille: { geometry: g } }) => n + (g.index?.count ?? g.getAttribute('position').count) / 3, 0) + acteurs.triangles,
    suivre: (instant, anime, versCamera) => {
      rythme.suivre(instant, anime);
      plateau.orienter(versCamera);
      const age = rythme.age(instant);
      etats.age.value = age;
      const part = Math.min(1, Math.max(0, (versCamera.length() - PRES) / (LOIN - PRES)));
      etats.grossi.value = 1 + (GROSSI - 1) * part;
      for (const { nom, support } of proteines) {
        etats.centres[nom].value.copy(plateau.place(nom));
        support.position.copy(etats.centres[nom].value);
        etats.ecoule[nom].value = ecoule(nom, age);
        ouverts[nom].value = ouverture(nom, age);
      }
    },
    envoyer: rythme.envoyer,
    lieu: rythme.lieu,
    viser: (ligne) => {
      const coupe = surLaCoupe(ligne);
      const filtre = plateau.place('potassium').add(new Vector3(0, HAUTEUR_FILTRE, 0));
      if (coupe && coupe.distanceTo(filtre) < FENETRE.demi) return 'filtre';
      const touches = proteines.flatMap(({ nom, maille }) => ligne.intersectObject(maille, false).filter((t) => visible(t.point, nom)).slice(0, 1).map((t) => ({ nom, distance: t.distance }))).toSorted((a, b) => a.distance - b.distance);
      const tranche = coupe && Math.abs(coupe.y) < DEMI_MEMBRANE && coupe.distanceTo(plateau.place('nmda')) < MEMBRANE_LOIN[1] ? coupe.distanceTo(ligne.ray.origin) : Infinity;
      const [premiere] = touches;
      if (premiere && premiere.distance <= tranche + 0.35) return premiere.nom; // entre deux hélices, on vise encore la protéine
      return tranche < Infinity ? 'membrane' : null;
    },
    isoler: (partie) => {
      const vue = (nom: string): number => (!partie || nom === partie ? 1 : partie === 'filtre' && nom === 'potassium' ? AUTOUR : EFFACE);
      (Object.keys(presences) as (keyof typeof presences)[]).forEach((nom) => { presences[nom].value = vue(nom); });
    },
    liberer: () => {
      groupe.removeFromParent();
      acteurs.liberer();
      proteines.forEach(({ maille }) => { maille.geometry.dispose(); [maille.material].flat().forEach((m) => { m.dispose(); }); });
    },
  };
}
