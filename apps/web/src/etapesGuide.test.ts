import { describe, expect, it } from 'vitest';
import { estFaite, etapesPour, suivante, suivreGestes, type Vue } from './etapesGuide';

const depart: Vue = { point: null, miroir: false, scene: 'cerveau' };

describe('étapes du guide', () => {
  it('suit l’ordre de la découverte, du premier geste à la fin', () => {
    expect(etapesPour(true, true)).toEqual(['tourner', 'approcher', 'partie', 'comparer', 'explorer', 'fin']);
  });
  it('sans 3D, ne demande pas de tourner une image ; sans face machine, ne demande pas de comparer', () => {
    expect(etapesPour(false, true)).toEqual(['partie', 'comparer', 'explorer', 'fin']);
    expect(etapesPour(false, false)).toEqual(['partie', 'explorer', 'fin']);
  });
  it('avance d’une étape, et la fin reste la fin', () => {
    const etapes = etapesPour(true, true);
    expect(suivante(etapes, 'approcher')).toBe('partie');
    expect(suivante(etapes, 'explorer')).toBe('fin');
    expect(suivante(etapes, 'fin')).toBe('fin');
  });
  it('reconnaît ce que le visiteur vient de faire', () => {
    expect(estFaite('partie', depart, depart)).toBe(false);
    expect(estFaite('partie', { ...depart, point: 'thalamus-gauche' }, depart)).toBe(true);
    expect(estFaite('comparer', depart, depart)).toBe(false);
    expect(estFaite('comparer', { ...depart, miroir: true }, depart)).toBe(true);
    expect(estFaite('explorer', { ...depart, point: 'axone' }, depart)).toBe(false);
    expect(estFaite('explorer', { ...depart, scene: 'neurone' }, depart)).toBe(true);
    expect(estFaite('tourner', { point: 'axone', miroir: true, scene: 'neurone' }, depart)).toBe(false); // cela se voit au geste
  });
});

describe('gestes du guide', () => {
  it('un doigt qui glisse assez loin compte, un effleurement non', () => {
    const gestes = suivreGestes('tourner');
    gestes.poser(1, { x: 0, y: 0 });
    expect(gestes.bouger(1, { x: 20, y: 0 })).toBe(false);
    expect(gestes.bouger(1, { x: 70, y: 0 })).toBe(true);
  });
  it('la souris qui passe sans bouton enfoncé ne compte pas', () => { expect(suivreGestes('tourner').bouger(1, { x: 500, y: 0 })).toBe(false); });
  it('deux doigts ne tournent pas le modèle', () => {
    const gestes = suivreGestes('tourner');
    gestes.poser(1, { x: 0, y: 0 });
    gestes.poser(2, { x: 100, y: 0 });
    expect(gestes.bouger(1, { x: -200, y: 0 })).toBe(false);
  });
  it('pour s’approcher, il faut deux doigts posés ensemble', () => {
    const gestes = suivreGestes('approcher');
    gestes.poser(1, { x: 0, y: 0 });
    expect(gestes.bouger(1, { x: 200, y: 0 })).toBe(false);
    gestes.poser(2, { x: 300, y: 0 });
    expect(gestes.bouger(2, { x: 340, y: 0 })).toBe(false);
    expect(gestes.bouger(1, { x: 160, y: 0 })).toBe(true);
    gestes.lever(2);
    expect(suivreGestes('approcher').bouger(2, { x: 0, y: 0 })).toBe(false);
  });
});
