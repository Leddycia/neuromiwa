// Zoomer encore, une fois au plus près, c'est demander l'échelle suivante. Dézoomer encore, une fois au plus loin, c'est remonter.
import type { Sens } from './passage';

const INSISTANCE = 1; // il faut insister un peu : un geste de trop ne fait pas changer d'échelle
const CRAN_DE_MOLETTE = 260;
const PINCEMENT = 0.3; // écart des doigts multiplié ou divisé par 1,35 environ
const OUBLI_MS = 900;
const JEU_PX = 16; // environ 2,5 mm : de vrais doigts qui glissent ne gardent jamais un écart parfaitement constant

export interface Seuil { readonly pousser: (effort: number, bord: Sens | null, maintenant: number) => Sens | null }
// « effort » : positif vers l'intérieur, négatif vers l'extérieur ; 1 suffit à franchir.
export function creerSeuil(): Seuil {
  let [cumul, dernier] = [0, -Infinity];
  return {
    pousser: (effort, bord, maintenant) => {
      const sens: Sens = effort > 0 ? 'descendre' : 'monter';
      if (effort === 0 || bord !== sens) { cumul = 0; return null; }
      cumul = maintenant - dernier > OUBLI_MS || Math.sign(cumul) !== Math.sign(effort) ? effort : cumul + effort;
      dernier = maintenant;
      if (Math.abs(cumul) < INSISTANCE) return null;
      cumul = 0;
      return sens;
    },
  };
}

interface Pincement { readonly ecart: number; readonly x: number; readonly y: number }
interface Depart extends Pincement { readonly bord: Sens | null }

// Relie la molette et le pincement au seuil. La fonction rendue retire les écouteurs.
// « dUnTrait » : un même geste peut-il atteindre le bord, puis le franchir ? Sinon, il en faut un autre.
export function ecouterSeuil(toile: HTMLCanvasElement, bord: () => Sens | null, surFranchir: (sens: Sens) => void, dUnTrait: () => boolean = () => true): () => void {
  const seuil = creerSeuil();
  const doigts = new Map<number, { readonly x: number; readonly y: number }>();
  let depart: Depart | null = null; // les deux doigts, quand le second s'est posé
  let compte = 0; // la part de l'écartement déjà comptée
  let instant = -1;
  const pousser = (effort: number): void => {
    const sens = seuil.pousser(effort, bord(), performance.now());
    if (sens) surFranchir(sens);
  };
  const pincement = (): Pincement | null => {
    const [a, b] = [...doigts.values()];
    return doigts.size === 2 && a && b ? { ecart: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : null;
  };
  const compter = (): void => {
    const ici = pincement();
    if (!depart || !ici || depart.ecart === 0 || ici.ecart === 0) return;
    const [change, glisse] = [Math.abs(ici.ecart - depart.ecart), Math.hypot(ici.x - depart.x, ici.y - depart.y)];
    const total = Math.log(ici.ecart / depart.ecart);
    if (glisse > JEU_PX && glisse >= change) { compte = total; pousser(0); return; } // les doigts glissent ensemble : la poussée est oubliée
    if (change < JEU_PX || total === compte) return;
    const effort = (total - compte) / PINCEMENT;
    compte = total;
    if (depart.bord !== null || dUnTrait()) pousser(effort);
  };
  const rouler = (e: WheelEvent): void => { pousser(-e.deltaY / CRAN_DE_MOLETTE); };
  const placer = (e: PointerEvent): void => { doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
  const poser = (e: PointerEvent): void => {
    if (e.pointerType !== 'touch') return;
    placer(e);
    const ici = pincement();
    [depart, compte] = [ici && { ...ici, bord: bord() }, 0];
  };
  const bouger = (e: PointerEvent): void => {
    if (!doigts.has(e.pointerId)) return;
    if (e.timeStamp !== instant) compter(); // un évènement par doigt : on ne mesure l'écart qu'une fois les deux à jour
    instant = e.timeStamp;
    placer(e);
  };
  const lever = (e: PointerEvent): void => { compter(); doigts.delete(e.pointerId); depart = null; };
  toile.addEventListener('wheel', rouler, { passive: true });
  toile.addEventListener('pointerdown', poser);
  toile.addEventListener('pointermove', bouger);
  toile.addEventListener('pointerup', lever);
  toile.addEventListener('pointercancel', lever);
  return () => {
    toile.removeEventListener('wheel', rouler);
    toile.removeEventListener('pointerdown', poser);
    toile.removeEventListener('pointermove', bouger);
    toile.removeEventListener('pointerup', lever);
    toile.removeEventListener('pointercancel', lever);
  };
}
