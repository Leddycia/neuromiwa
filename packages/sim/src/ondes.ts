// Sépare un signal en bandes d'ondes et mesure leur force, avec une transformée de Fourier rapide. Calcul pur.
// Le même calcul existe en Python (calculs/eeg) ; ondes.test.ts compare les deux.

export interface Bande { readonly bas: number; readonly haut: number } // en Hz : le bas est compris, le haut non
export interface Spectre { readonly re: Float64Array; readonly im: Float64Array; readonly frequence: number } // mesures par seconde

// Transformée de Fourier rapide, de Cooley et Tukey. « sens » : -1 pour analyser, 1 pour reconstruire.
function transformer(re0: ArrayLike<number>, im0: ArrayLike<number> | null, sens: 1 | -1): readonly [Float64Array, Float64Array] {
  const n = re0.length;
  if (n < 2 || !Number.isInteger(Math.log2(n))) throw new Error(`Il faut une puissance de 2 mesures, pas ${n}`);
  const [re, im] = [new Float64Array(n), new Float64Array(n)];
  // Les mesures sont rangées dans l'ordre des bits inversés, puis réunies deux par deux, quatre par quatre, et ainsi de suite.
  for (let i = 0, j = 0; i < n; i++) {
    re[j] = re0[i] ?? 0;
    im[j] = im0?.[i] ?? 0;
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
  }
  for (let moitie = 1; moitie < n; moitie *= 2) {
    for (let k = 0; k < moitie; k++) {
      const angle = (sens * Math.PI * k) / moitie;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      for (let a = k; a < n; a += 2 * moitie) {
        const b = a + moitie;
        const [ar, ai, br, bi] = [re[a] ?? 0, im[a] ?? 0, re[b] ?? 0, im[b] ?? 0];
        const [x, y] = [br * c - bi * s, br * s + bi * c];
        re[a] = ar + x; im[a] = ai + y;
        re[b] = ar - x; im[b] = ai - y;
      }
    }
  }
  return [re, im];
}

export function analyser(signal: ArrayLike<number>, frequence: number): Spectre {
  const [re, im] = transformer(signal, null, -1);
  return { re, im, frequence };
}

// Les rangs d'une bande, dans la première moitié du spectre ; la seconde en est le reflet.
function rangs({ re, frequence }: Spectre, { bas, haut }: Bande): readonly [number, number] {
  const parHertz = re.length / frequence;
  const [debut, fin] = [Math.ceil(bas * parHertz), Math.ceil(haut * parHertz)];
  if (debut < 1 || fin > re.length / 2 || fin <= debut) throw new Error(`Bande impossible : ${bas} à ${haut} Hz`);
  return [debut, fin];
}

// Le signal reconstruit avec les seules ondes de cette bande.
export function garder(spectre: Spectre, bande: Bande): Float64Array {
  const n = spectre.re.length;
  const [debut, fin] = rangs(spectre, bande);
  const dedans = (k: number): boolean => { const rang = Math.min(k, n - k); return rang >= debut && rang < fin; };
  const [re] = transformer(spectre.re.map((v, k) => (dedans(k) ? v : 0)), spectre.im.map((v, k) => (dedans(k) ? v : 0)), 1);
  return re.map((v) => v / n);
}

// La force des ondes d'une bande : leur valeur efficace, dans l'unité du signal (racine de la moyenne des carrés).
export function forceDe(spectre: Spectre, bande: Bande): number {
  const [debut, fin] = rangs(spectre, bande);
  let somme = 0;
  for (let k = debut; k < fin; k++) somme += (spectre.re[k] ?? 0) ** 2 + (spectre.im[k] ?? 0) ** 2;
  return Math.sqrt(2 * somme) / spectre.re.length;
}
