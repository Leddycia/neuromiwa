import { describe, expect, it } from 'vitest';
import { hauteurVisee } from './hauteur';

const viser = (largeur: number, hauteur: number): number => hauteurVisee(largeur / hauteur, hauteur);

describe('la hauteur visée sur la synapse', () => {
  it('met la fente au milieu d’un téléphone couché, barre d’adresse visible ou non', () => {
    for (const [largeur, hauteur] of [[853, 325], [853, 384], [800, 304], [667, 311], [667, 375]] as const) expect(viser(largeur, hauteur)).toBe(0);
  });
  it('ne change pas sur un ordinateur, même dans une fenêtre large', () => {
    for (const [largeur, hauteur] of [[1280, 720], [1366, 657], [1920, 945], [2560, 950]] as const) expect(viser(largeur, hauteur)).toBe(0.1);
  });
  it('ne change pas sur un téléphone debout, ni sur une tablette', () => {
    for (const [largeur, hauteur] of [[411, 780], [320, 460], [768, 1024]] as const) expect(viser(largeur, hauteur)).toBe(-0.1);
    expect(viser(1024, 768)).toBe(0.1);
  });
});
