'use client';
// Le guide de prise en main : il montre un bouton ou un geste à la fois, et voit quand le visiteur l'a fait. Il n'oblige à rien.
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { ANCRE_GUIDE } from './ancreGuide';
import { estFaite, etapesPour, suivante, suivreGestes, type Etape, type Vue } from './etapesGuide';
import { changer, usePreferences } from './preferences';

interface Options extends Vue { readonly en3D: boolean; readonly avecMiroir: boolean; readonly pret: boolean; readonly toile: RefObject<HTMLElement | null> }
export interface Guide {
  readonly etape: Etape | null; // null : pas de guide en ce moment
  readonly depart: number; // change à chaque fois qu'on relance le guide
  readonly numero: number;
  readonly total: number;
  readonly faite: boolean;
  readonly propose: boolean; // première visite : on le propose, une seule fois
  readonly commencer: () => void;
  readonly avancer: () => void;
  readonly quitter: () => void;
}
interface Suivi { readonly etape: Etape; readonly depart: Vue; readonly faite: boolean }

export function useGuide({ point, miroir, scene, en3D, avecMiroir, pret, toile }: Options): Guide {
  const { guideVu } = usePreferences();
  const [suivi, setSuivi] = useState<Suivi | null>(null);
  const [departs, setDeparts] = useState(0);
  const etapes = etapesPour(en3D, avecMiroir);
  const ouvrir = (etape: Etape): void => {
    const vue = { point, miroir, scene };
    setSuivi({ etape, depart: vue, faite: estFaite(etape, vue, vue) });
  };
  // La 3D vient d'être coupée ou de manquer : l'étape en cours n'a plus de sens, on reprend à la première possible.
  if (suivi && !etapes.includes(suivi.etape)) ouvrir(etapes[0] ?? 'fin');
  const finir = useCallback(() => { setSuivi(null); changer({ guideVu: true }); }, []);
  const etape = suivi?.etape ?? null;

  useEffect(() => { // une étape faite le reste, même si le visiteur referme ce qu'il a ouvert
    setSuivi((s) => (s && !s.faite && estFaite(s.etape, { point, miroir, scene }, s.depart) ? { ...s, faite: true } : s));
  }, [point, miroir, scene]);

  useEffect(() => {
    const zone = toile.current;
    if (!zone || (etape !== 'tourner' && etape !== 'approcher')) return;
    const arret = new AbortController();
    const reussir = (): void => { setSuivi((s) => (s?.etape === etape ? { ...s, faite: true } : s)); };
    const gestes = suivreGestes(etape);
    const ecouter = { signal: arret.signal, passive: true };
    zone.addEventListener('pointerdown', (e) => { gestes.poser(e.pointerId, { x: e.clientX, y: e.clientY }); }, ecouter);
    zone.addEventListener('pointermove', (e) => { if (gestes.bouger(e.pointerId, { x: e.clientX, y: e.clientY })) reussir(); }, ecouter);
    for (const fin of ['pointerup', 'pointercancel'] as const) zone.addEventListener(fin, (e) => { gestes.lever(e.pointerId); }, ecouter);
    if (etape === 'approcher') zone.addEventListener('wheel', reussir, ecouter);
    return () => { arret.abort(); };
  }, [etape, toile]);

  // Qui explore déjà seul n'a pas besoin du guide : la proposition s'efface, et le guide reste dans l'aide.
  const arrivee = useRef<string | null>(null);
  useEffect(() => {
    if (!pret || guideVu || etape) return;
    const ici = `${scene} ${point ?? ''} ${miroir}`;
    arrivee.current ??= ici;
    if (arrivee.current !== ici) changer({ guideVu: true });
  }, [etape, guideVu, miroir, point, pret, scene]);

  const commencer = (): void => { setDeparts((n) => n + 1); ouvrir(etapes[0] ?? 'fin'); };
  useEffect(() => { // venu de la page d'aide : le guide s'ouvre dès que la vue est là
    if (!pret || location.hash !== ANCRE_GUIDE) return;
    history.replaceState(null, '', location.pathname + location.search);
    commencer();
  });
  return {
    etape, depart: departs, numero: etape ? etapes.indexOf(etape) + 1 : 0, total: etapes.length - 1, faite: suivi?.faite ?? false, propose: pret && !guideVu && etape === null,
    commencer, avancer: () => { if (!etape || etape === 'fin') finir(); else ouvrir(suivante(etapes, etape)); }, quitter: finir,
  };
}
