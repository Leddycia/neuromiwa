import { describe, expect, it } from 'vitest';
import { codeDeLaVisite } from './avance.mjs';

const page = '<script src="/_next/static/chunks/page.js"></script><script src="/_next/static/chunks/commun.js"></script>';

describe('code 3D préparé par l’accueil', () => {
  it('liste une fois chaque morceau chargé plus tard, sans ceux de la page', async () => {
    const contenus = { 'static/chunks/page.js': 'e.l(["static/chunks/a.js","static/chunks/b-1.js"]);e.l(["static/chunks/a.js","static/chunks/commun.js"])', 'static/chunks/commun.js': '' };
    expect(await codeDeLaVisite(page, (nom) => contenus[nom])).toEqual(['/_next/static/chunks/a.js', '/_next/static/chunks/b-1.js']);
  });
  it('arrête la construction si rien n’est trouvé', async () => { await expect(codeDeLaVisite(page, () => '')).rejects.toThrow(/introuvable/); });
});
