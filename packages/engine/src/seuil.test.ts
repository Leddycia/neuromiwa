import { describe, expect, it } from 'vitest';
import type { Sens } from './passage';
import { ecouterSeuil } from './seuil';

type Paire = readonly [number, number]; // abscisse de chaque doigt
interface Options { readonly unParUn?: boolean; readonly avant?: (rang: number) => void } // « avant » : appelé avant chaque image
interface Essai { readonly franchis: string[]; readonly geste: (images: readonly Paire[], options?: Options) => void; readonly mettre: (bord: Sens | null) => void }

// Deux doigts, comme le navigateur les envoie : un évènement par doigt et, pour une même image, la même heure.
function essayer(dUnTrait: boolean): Essai {
  const toile = new EventTarget();
  const franchis: string[] = [];
  let [bord, heure]: [Sens | null, number] = ['descendre', 0];
  ecouterSeuil(toile as HTMLCanvasElement, () => bord, (s) => { franchis.push(s); }, () => dUnTrait);
  const envoyer = (type: string, pointerId: number, clientX: number): void => {
    const e = Object.assign(new Event(type), { pointerId, clientX, clientY: 0, pointerType: 'touch' });
    Object.defineProperty(e, 'timeStamp', { value: heure });
    toile.dispatchEvent(e);
  };
  const geste = (images: readonly Paire[], { unParUn = false, avant }: Options = {}): void => {
    const [debut] = images;
    if (!debut) return;
    heure += 16;
    envoyer('pointerdown', 1, debut[0]); envoyer('pointerdown', 2, debut[1]);
    for (const [rang, [a, b]] of images.slice(1).entries()) {
      avant?.(rang);
      heure += 16;
      envoyer('pointermove', 1, a);
      if (unParUn) heure += 16;
      envoyer('pointermove', 2, b);
    }
    heure += 16;
    const fin = images.at(-1) ?? debut;
    envoyer('pointerup', 1, fin[0]); envoyer('pointerup', 2, fin[1]);
  };
  return { franchis, geste, mettre: (nouveau) => { bord = nouveau; } };
}
const images = (nombre: number, paire: (part: number) => Paire): Paire[] => Array.from({ length: nombre + 1 }, (_, i) => paire(i / nombre));
const ecarter = (de: number, a: number): Paire[] => images(10, (part) => [200 - (de + (a - de) * part) / 2, 200 + (de + (a - de) * part) / 2]);
const PRESQUE = ecarter(100, 131); // un effort de 0,9 : juste sous le seuil
const COTE = images(12, (part) => [100 - 96 * part, 200 - 96 * part]);

describe('deux doigts, au bord de l’échelle', () => {
  it.each([['ensemble', false], ['l’un après l’autre', true]])('qui glissent %s ne poussent pas, même après une poussée presque suffisante', (_, unParUn) => {
    const { franchis, geste } = essayer(true);
    geste(PRESQUE);
    geste(COTE, { unParUn });
    expect(franchis).toEqual([]);
  });
  it('qui glissent font oublier la poussée d’avant', () => {
    const { franchis, geste } = essayer(true);
    geste(PRESQUE); geste(COTE); geste(ecarter(100, 120));
    expect(franchis).toEqual([]);
  });
  it('qui glissent avec un léger écart, comme de vrais doigts, ne poussent pas non plus', () => {
    const { franchis, geste } = essayer(true);
    geste(PRESQUE);
    geste(images(12, (part) => [100 - 96 * part, 200 - 96 * part + 14 * Math.sin(part * 9)]));
    expect(franchis).toEqual([]);
  });
  it('qui s’écartent en deux fois franchissent, et un seul doigt qui bouge suffit', () => {
    const { franchis, geste } = essayer(true);
    geste(PRESQUE); geste(images(10, (part) => [100, 200 + 40 * part]));
    expect(franchis).toEqual(['descendre']);
  });
  it('à l’intérieur, le geste qui atteint la paroi ne la franchit pas : il en faut un autre', () => {
    const { franchis, geste, mettre } = essayer(false);
    mettre(null);
    geste(ecarter(60, 200), { avant: (rang) => { if (rang === 4) mettre('descendre'); } }); // il bute en cours de geste
    expect(franchis).toEqual([]);
    geste(ecarter(60, 100));
    expect(franchis).toEqual(['descendre']);
  });
  it('ailleurs, un seul grand geste peut atteindre le bord et le franchir', () => {
    const { franchis, geste } = essayer(true);
    geste(ecarter(60, 200));
    expect(franchis.length).toBeGreaterThan(0);
  });
});
