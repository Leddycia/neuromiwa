'use client';
// Le Miroir ouvert s'écrit dans l'adresse (#miroir, ou #miroir-attention pour une comparaison précise) : on peut le partager, et le bouton Retour le ferme.
import { useSyncExternalStore } from 'react';
import { ANCRE_MIROIR, ancreComparaison } from './adresses';

const estOuvert = (): boolean => location.hash === ANCRE_MIROIR || location.hash.startsWith(ancreComparaison(''));
// La comparaison demandée par l'adresse, s'il y en a une.
export const comparaisonVoulue = (): string => location.hash.slice(ancreComparaison('').length);
const abonnes = new Set<() => void>();
const suivre = (f: () => void): (() => void) => {
  abonnes.add(f);
  addEventListener('popstate', f);
  addEventListener('hashchange', f);
  return () => { abonnes.delete(f); removeEventListener('popstate', f); removeEventListener('hashchange', f); };
};
export const useMiroir = (): boolean => useSyncExternalStore(suivre, estOuvert, () => false);
// Va à une autre vue, une autre partie ou une comparaison, sans recharger.
export function allerA(chemin: string): void {
  const [page = '', ancre] = chemin.split('#');
  history.pushState(null, '', page + location.search + (ancre ? `#${ancre}` : ''));
  abonnes.forEach((f) => { f(); });
}
export function basculerMiroir(ouvrir: boolean): void {
  if (ouvrir !== estOuvert()) allerA(location.pathname + (ouvrir ? ANCRE_MIROIR : ''));
}
