import { statSync } from 'node:fs';
import type { Appareil } from '@neuromiwa/engine/qualite';
import { BUSTE, FICHIERS_CERVEAU } from '@neuromiwa/scenes/fichiers';
import { describe, expect, it } from 'vitest';
import { aPreparer, lireListe } from './avance';

const telephone: Appareil = { tactile: true, largeur: 384, memoireGo: 4, economie: false };
const ordinateur: Appareil = { tactile: false, largeur: 1280, memoireGo: 8, economie: false };
const vue = { image: 'auto', entreeVue: true } as const;

describe('préparer la visite depuis l’accueil', () => {
  it('prend les fichiers de la qualité que la visite choisira', () => {
    expect(aPreparer(vue, telephone, false)).toEqual(FICHIERS_CERVEAU.mobile.map((f) => `/3d/cerveau-v2/${f}`));
    expect(aPreparer(vue, ordinateur, false)).toEqual(FICHIERS_CERVEAU.bureau.map((f) => `/3d/cerveau-v2/${f}`));
    expect(aPreparer({ ...vue, image: 'legere' }, ordinateur, false)).toEqual(aPreparer(vue, telephone, false));
  });
  it('commence par l’entrée si elle n’a jamais été vue', () => {
    expect(aPreparer({ ...vue, entreeVue: false }, telephone, false)[0]).toBe(`/3d/cerveau-v2/${BUSTE}`);
  });
  it('ne télécharge rien sans 3D, en économie de données ou sur une connexion faible', () => {
    expect(aPreparer({ ...vue, image: 'texte' }, ordinateur, false)).toEqual([]);
    expect(aPreparer({ ...vue, image: 'fine' }, { ...telephone, economie: true }, false)).toEqual([]);
    expect(aPreparer(vue, telephone, true)).toEqual([]);
  });
  it('n’accepte qu’une liste de scripts du site', () => {
    expect(lireListe(['/_next/static/chunks/a-1.js'])).toEqual(['/_next/static/chunks/a-1.js']);
    for (const fausse of [null, {}, [3], ['https://ailleurs.example/a.js'], ['/_next/static/chunks/../a.js']]) expect(() => lireListe(fausse)).toThrow(/illisible/);
  });
  it('tient dans 2,2 Mo sur téléphone', () => {
    const dossier = new URL('../../../essais/l3-cerveau-complet/', import.meta.url);
    const poids = FICHIERS_CERVEAU.mobile.map((f) => statSync(new URL(`${f.endsWith('.webp') ? 'decor' : 'modeles'}/${f}`, dossier)).size);
    expect(poids.reduce((a, b) => a + b, 0)).toBeLessThan(2.2e6);
  });
});
