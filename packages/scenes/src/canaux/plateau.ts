// Les trois canaux restent côte à côte, face au visiteur, et chacun tourne sur lui-même quand on tourne autour. La coupe passe toujours par leurs trois axes : on voit dans chaque passage. Calcul pur.
import { Vector3 } from 'three/webgpu';
import { CANAUX } from './lieux';
import type { Canal } from './rythme';

export interface Plateau {
  readonly droite: Vector3; // horizontale, vers la droite de l'écran
  readonly versOeil: Vector3; // horizontale, vers le visiteur
  readonly point: (ecart: number) => Vector3; // sur la ligne des canaux
  readonly place: (canal: Canal) => Vector3;
  readonly orienter: (versCamera: Vector3) => void;
  readonly pivoter: (ecart: number) => void; // on regarde ce point : c'est autour de lui que les canaux tournent
}
const HAUT = new Vector3(0, 1, 0);
const PRESQUE_VERTICAL = 1e-3;

export function creerPlateau(): Plateau {
  const [droite, versOeil] = [new Vector3(1, 0, 0), new Vector3(0, 0, 1)];
  let [pivot, ancre] = [0, new Vector3()];
  const point = (ecart: number): Vector3 => ancre.clone().addScaledVector(droite, ecart - pivot);
  return {
    droite, versOeil, point,
    place: (canal) => point(CANAUX[canal].ecart),
    orienter: ({ x, z }) => {
      if (Math.hypot(x, z) < PRESQUE_VERTICAL) return; // vu d'aplomb, il garde son orientation
      versOeil.set(x, 0, z).normalize();
      droite.crossVectors(HAUT, versOeil);
    },
    pivoter: (ecart) => { [ancre, pivot] = [point(ecart), ecart]; },
  };
}
