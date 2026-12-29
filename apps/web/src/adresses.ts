// Chaque vue a une adresse à partager : /langue/scène/structure/
export const adresse = (langue: string, scene?: string, point?: string | null): string => `/${[langue, scene, point].filter(Boolean).join('/')}/`;
// La comparaison avec l'IA : ouverte sur la première, ou sur celle que l'on nomme.
export const ANCRE_MIROIR = '#miroir';
export const ancreComparaison = (id: string): string => `${ANCRE_MIROIR}-${id}`;
export const lireScene = (chemin: string, connues: readonly string[], sinon: string): string => {
  const [, scene] = chemin.split('/').filter(Boolean);
  return scene && connues.includes(scene) ? scene : sinon;
};
export const lirePoint = (chemin: string, connus: readonly string[]): string | null => {
  const [, , point] = chemin.split('/').filter(Boolean);
  return point && connus.includes(point) ? point : null;
};
// La même page dans une autre langue.
export const traduire = (chemin: string, langue: string): string => `/${[langue, ...chemin.split('/').filter(Boolean).slice(1)].join('/')}/`;
