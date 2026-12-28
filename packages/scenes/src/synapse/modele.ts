// Charge la synapse tirée du tissu humain, pose ses matières, y place les petites pièces et sait où se trouve chaque partie.
import { Mesh, Vector3, type Group, type Object3D, type Raycaster } from 'three/webgpu';
import { uniform } from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { lireModele } from '../lireModele';
import { viserParmi, type Reperes } from '../neurone/viser';
import { creerActeurs, NOMBRES, RANGS } from './acteurs';
import { FENTE, RECEPTEURS, VESICULES } from './lieux';
import { couchesDe, COUPE, creerCellule, creerVoisinage, type Milieu, type Reglage } from './matiere';
import LISTE from './pieces.json';
import type { Signaux } from './signaux';

export type Partie = 'bouton' | 'vesicules' | 'fente' | 'recepteurs' | 'epine';
export interface Modele {
  readonly groupe: Group;
  readonly triangles: number;
  readonly viser: (ligne: Raycaster) => Partie | null;
  readonly isoler: (partie: string | null) => void;
  readonly liberer: () => void;
}
const COULEURS = Object.fromEntries(LISTE.map((p) => [p.id, p.couleur])) as Readonly<Record<Partie, string>>;
const EFFACE = 0.2;
const TOUCHABLE = 1.2; // µm : plus loin du contact, la forme se fond dans le tissu

function trouver(racine: Object3D, nom: string): Mesh {
  const objet = racine.getObjectByName(nom);
  const maille = objet instanceof Mesh ? objet : objet?.children.find((e): e is Mesh => e instanceof Mesh);
  if (!maille) throw new Error(`Pièce absente de la synapse : ${nom}`);
  return maille as Mesh;
}
const compter = ({ geometry: g, count = 1 }: Mesh): number => ((g.index?.count ?? g.getAttribute('position').count) / 3) * count;
const echelleDe = (maille: Mesh): number => maille.getWorldScale(new Vector3()).x;

export async function chargerModele(contexte: Contexte, signaux: Signaux, presents: Reglage, milieu: Milieu, fichier: string): Promise<Modele> {
  const groupe = await lireModele(contexte.adresse(fichier));
  groupe.updateMatrixWorld(true);
  const [bouton, epine, voisins, vesicule, recepteur] = ['bouton', 'epine', 'voisins', 'vesicule', 'recepteur'].map((nom) => trouver(groupe, nom)) as [Mesh, Mesh, Mesh, Mesh, Mesh];
  const presences: Readonly<Record<Partie, Reglage>> = { bouton: uniform(1), vesicules: uniform(1), fente: uniform(1), recepteurs: uniform(1), epine: uniform(1) };
  const grandes = [
    [voisins, creerVoisinage(milieu)],
    [epine, creerCellule({ membrane: COULEURS.epine, interieur: '#a8564f', eclat: signaux.epine, presence: presences.epine, echelle: echelleDe(epine), dense: true }, milieu)],
    [bouton, creerCellule({ membrane: COULEURS.bouton, interieur: '#57438c', eclat: signaux.bouton, presence: presences.bouton, echelle: echelleDe(bouton) }, milieu)],
  ] as const;
  grandes.forEach(([maille, matiere]) => { maille.material = matiere; });
  epine.count = couchesDe({ dense: true });
  bouton.count = couchesDe({});
  const acteurs = creerActeurs(contexte, vesicule, recepteur, signaux, presents, presences, milieu);
  [vesicule, recepteur].forEach((m) => { m.removeFromParent(); m.geometry.dispose(); }); // seules leurs copies servent
  groupe.add(...acteurs.mailles);

  const petites: readonly { readonly place: Vector3; readonly partie: Partie; readonly rang?: number | undefined }[] = [
    ...VESICULES.slice(0, NOMBRES[contexte.niveau].vesicules).map((place) => ({ place, partie: 'vesicules' as const })),
    ...RECEPTEURS.map((place, i) => ({ place, partie: 'recepteurs' as const, rang: RANGS[i] })), ...FENTE.map((place) => ({ place, partie: 'fente' as const })),
  ];
  const visible = (point: Vector3): boolean => point.dot(milieu.regard.value) < COUPE && point.length() < TOUCHABLE;
  return {
    groupe,
    triangles: grandes.reduce((n, [m]) => n + compter(m), 0) + acteurs.triangles,
    // On touche ce que la coupe laisse voir : d'abord les petites pièces, puis la cellule où l'on est.
    viser: (ligne) => {
      const [paroi] = ligne.intersectObjects([bouton, epine], false).filter((t) => visible(t.point));
      const vues = petites.filter(({ place, rang = 0 }) => rang <= presents.value && visible(place)); // un récepteur absent ne se touche pas
      const reperes: Reperes = { places: Float32Array.from(vues.flatMap(({ place }) => place.toArray())), parties: vues.map((p) => p.partie) };
      const petite = viserParmi(reperes, ligne.ray.origin, ligne.ray.direction, (paroi?.distance ?? Infinity) + 0.02) as Partie | null;
      return petite ?? (paroi ? (paroi.object === epine ? 'epine' : 'bouton') : null);
    },
    isoler: (partie) => { (Object.keys(presences) as Partie[]).forEach((p) => { presences[p].value = !partie || p === partie ? 1 : EFFACE; }); },
    liberer: () => {
      groupe.removeFromParent();
      acteurs.liberer();
      grandes.forEach(([maille, matiere]) => { maille.geometry.dispose(); matiere.dispose(); });
    },
  };
}
