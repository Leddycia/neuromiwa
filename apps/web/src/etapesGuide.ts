// Les étapes du guide de prise en main. Calcul pur : la page fournit ce qu'elle sait, et le guide dit où en est le visiteur.
export type Etape = 'tourner' | 'approcher' | 'partie' | 'comparer' | 'explorer' | 'fin';

// Sans 3D, on ne tourne pas autour d'une image ; sans face « machine », il n'y a rien à comparer.
export const etapesPour = (en3D: boolean, avecMiroir: boolean): readonly Etape[] =>
  [...(en3D ? ['tourner', 'approcher'] as const : []), 'partie', ...(avecMiroir ? ['comparer'] as const : []), 'explorer', 'fin'];

export function suivante(etapes: readonly Etape[], etape: Etape): Etape {
  return etapes[etapes.indexOf(etape) + 1] ?? 'fin';
}

export interface Vue { readonly point: string | null; readonly miroir: boolean; readonly scene: string }
// Le visiteur vient-il de faire ce que l'étape demande ? Tourner et s'approcher se voient aux gestes, pas ici.
export function estFaite(etape: Etape, vue: Vue, depart: Vue): boolean {
  if (etape === 'partie') return vue.point !== null;
  if (etape === 'comparer') return vue.miroir;
  return etape === 'explorer' && vue.scene !== depart.scene;
}

export interface Position { readonly x: number; readonly y: number }
export interface Gestes { readonly poser: (id: number, p: Position) => void; readonly bouger: (id: number, p: Position) => boolean; readonly lever: (id: number) => void }
const ASSEZ_PX = 60; // un effleurement ne compte pas
// Un doigt qui glisse tourne le modèle, deux doigts l'approchent. « bouger » répond vrai quand le geste est assez ample.
export function suivreGestes(etape: Etape): Gestes {
  const doigts = new Map<number, Position>();
  const voulus = etape === 'tourner' ? 1 : 2;
  let parcouru = 0;
  return {
    poser: (id, p) => { doigts.set(id, p); },
    bouger: (id, p) => {
      const avant = doigts.get(id);
      if (!avant) return false;
      doigts.set(id, p);
      if (doigts.size === voulus) parcouru += Math.hypot(p.x - avant.x, p.y - avant.y);
      return parcouru >= ASSEZ_PX;
    },
    lever: (id) => { doigts.delete(id); },
  };
}
