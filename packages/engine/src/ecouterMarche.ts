// Les gestes à l'intérieur d'un modèle. Un doigt ou la souris : regarder. Deux doigts ou la molette : avancer. Bouton droit, Maj ou deux doigts qui glissent : aller de côté.
import { IMMOBILE, type Allure, type Marche } from './marche';

const CRAN_PX = 120;
const LIGNE_PX = 40; // Firefox compte la molette en lignes
const PINCEMENT_AU_CLAVIER = 10; // un pavé tactile envoie le pincement comme une molette très fine, avec Ctrl
const CRANS_MAX = 2; // par événement
const PAS_PAR_PINCEMENT = 6; // écart des doigts multiplié par 2,7
const PROFONDEUR = 7; // pas : ce qui se trouve à cette distance suit exactement les doigts
const REGARD = 1.8; // un peu plus vite que la main : on se retourne en deux gestes
const RESERVES = 'input, select, textarea, [contenteditable], [role="slider"], dialog, [role="dialog"], .liste, .carte'; // les flèches y servent déjà
const TOUCHES: Readonly<Record<string, readonly [Partial<Allure>, Partial<Allure>]>> = { // seule, puis avec Maj
  ArrowUp: [{ devant: 1 }, { haut: 1 }], ArrowDown: [{ devant: -1 }, { haut: -1 }], ArrowLeft: [{ tour: -1 }, { cote: -1 }], ArrowRight: [{ tour: 1 }, { cote: 1 }],
};

export interface Commandes extends Pick<Marche, 'regarder' | 'pousser' | 'tenir'> { readonly surGeste: () => void }
export interface Mesure { readonly pas: number; readonly parPixel: number } // parPixel : largeur d'un pixel à une unité de distance
export interface Ecoute { readonly enGeste: () => boolean; readonly oublier: () => void }

interface Doigt { readonly x: number; readonly y: number }
const milieu = (doigts: readonly Doigt[]): Doigt => ({ x: doigts.reduce((s, d) => s + d.x, 0) / doigts.length, y: doigts.reduce((s, d) => s + d.y, 0) / doigts.length });
const ecart = ([a, b]: readonly Doigt[]): number => (a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0);
const additionner = (parts: readonly Partial<Allure>[]): Allure => parts.reduce<Allure>((total, p) => ({
  devant: total.devant + (p.devant ?? 0), cote: total.cote + (p.cote ?? 0), haut: total.haut + (p.haut ?? 0), tour: total.tour + (p.tour ?? 0),
}), IMMOBILE);

// « mesurer » rend null quand le visiteur est dehors : les gestes vont alors à la rotation habituelle.
export function ecouterMarche(toile: HTMLCanvasElement, clavier: Window, mesurer: () => Mesure | null, commandes: Commandes): Ecoute {
  const doigts = new Map<number, Doigt>();
  const tenues = new Map<string, Partial<Allure>>();
  let mien = false; // un geste garde le même sens du début à la fin
  let deCote = false;

  const presser = (e: PointerEvent): void => {
    if (doigts.size === 0) { mien = mesurer() !== null; deCote = e.button !== 0 || e.shiftKey; }
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (mien) commandes.surGeste();
  };
  const bouger = (e: PointerEvent): void => {
    if (!doigts.has(e.pointerId)) return;
    const avant = [...doigts.values()];
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const mesure = mien ? mesurer() : null;
    if (!mesure) return;
    const apres = [...doigts.values()];
    const [de, a] = [milieu(avant), milieu(apres)];
    const [dx, dy] = [(a.x - de.x) * mesure.parPixel, (a.y - de.y) * mesure.parPixel];
    commandes.surGeste();
    if (doigts.size === 1 && !deCote) { commandes.regarder(dx * REGARD, dy * REGARD); return; }
    const approche = ecart(avant) > 0 && ecart(apres) > 0 ? Math.log(ecart(apres) / ecart(avant)) * PAS_PAR_PINCEMENT * mesure.pas : 0;
    commandes.pousser(-dx * PROFONDEUR * mesure.pas, dy * PROFONDEUR * mesure.pas, approche);
  };
  const lever = (e: PointerEvent): void => { doigts.delete(e.pointerId); if (doigts.size === 0) mien = false; };
  const rouler = (e: WheelEvent): void => {
    const mesure = mesurer();
    if (!mesure) return;
    e.preventDefault();
    commandes.surGeste();
    const crans = (e.deltaY * (e.deltaMode === 1 ? LIGNE_PX : 1) * (e.ctrlKey ? PINCEMENT_AU_CLAVIER : 1)) / CRAN_PX;
    commandes.pousser(0, 0, -Math.min(CRANS_MAX, Math.max(-CRANS_MAX, crans)) * mesure.pas);
  };
  const enfoncer = (e: KeyboardEvent): void => {
    const touche = TOUCHES[e.key];
    const reservee = (e.target as Partial<Element> | null)?.closest?.(RESERVES);
    if (!touche || reservee || e.ctrlKey || e.altKey || e.metaKey || !mesurer()) return;
    e.preventDefault();
    commandes.surGeste();
    tenues.set(e.key, touche[e.shiftKey ? 1 : 0]);
    commandes.tenir(additionner([...tenues.values()]));
  };
  const relacher = (e: KeyboardEvent): void => { if (tenues.delete(e.key)) commandes.tenir(additionner([...tenues.values()])); };
  const toutLacher = (): void => { doigts.clear(); mien = false; if (tenues.size > 0) { tenues.clear(); commandes.tenir(IMMOBILE); } };

  const arret = new AbortController();
  const { signal } = arret;
  toile.addEventListener('pointerdown', presser, { signal });
  toile.addEventListener('pointermove', bouger, { signal });
  toile.addEventListener('pointerup', lever, { signal });
  toile.addEventListener('pointercancel', lever, { signal });
  toile.addEventListener('wheel', rouler, { signal, passive: false });
  clavier.addEventListener('keydown', enfoncer, { signal });
  clavier.addEventListener('keyup', relacher, { signal });
  clavier.addEventListener('blur', toutLacher, { signal });
  return { enGeste: () => mien && doigts.size > 0, oublier: () => { arret.abort(); } };
}
