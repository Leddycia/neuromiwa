import { readFileSync } from 'node:fs';
import { BufferAttribute, BufferGeometry, Color, Mesh } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { FICHIERS_CERVEAU, LOBES } from '../fichiers';
import { boiteDuLobe, decoderLobes, estUnLobe, lobeDe, marquerLobes, masqueDe, type FichierLobes } from './lobes';
import LISTE from './pieces.json';

const dossier = new URL('../../../../essais/l3-cerveau-complet/modeles/', import.meta.url);
const lire = (nom: string): FichierLobes => JSON.parse(readFileSync(new URL(nom, dossier), 'utf8')) as FichierLobes;
const paires = (...octets: readonly number[]): string => btoa(String.fromCharCode(...octets));
const vide = { sommets: 0, lobes: '' };
const petit: FichierLobes = { lobes: ['frontal', 'parietal', 'temporal', 'occipital'], pieces: { 'hemisphere-gauche': { sommets: 5, lobes: paires(1, 2, 0, 1, 4, 2) }, 'hemisphere-droit': vide } };
const maille = (n: number): Mesh => new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => i), 3)));

describe('le fichier des lobes', () => {
  it.each(['mobile', 'bureau'] as const)('« %s » : chaque hémisphère a ses quatre lobes, dans des parts plausibles', (niveau) => {
    expect(FICHIERS_CERVEAU[niveau]).toContain(LOBES[niveau]);
    for (const [piece, etiquettes] of decoderLobes(lire(LOBES[niveau]))) {
      const part = (n: number): number => etiquettes.filter((e) => e === n).length / etiquettes.length;
      const [hors, frontal, parietal, temporal, occipital] = [0, 1, 2, 3, 4].map(part) as [number, number, number, number, number];
      expect(hors, piece).toBeLessThan(0.1); // l'insula et la coupe entre les hémisphères
      expect(frontal, piece).toBeGreaterThan(Math.max(parietal, temporal, occipital)); // le plus grand des lobes
      expect(occipital, piece).toBeLessThan(Math.min(parietal, temporal)); // le plus petit
      expect(occipital, piece).toBeGreaterThan(0.05);
    }
  });
  it('se lit par suites', () => { expect([...decoderLobes(petit).get('hemisphere-gauche') ?? []]).toEqual([1, 1, 0, 4, 4]); });
  it('un fichier tronqué, incomplet ou d’un autre ordre est refusé', () => {
    const avec = (lobes: string): FichierLobes => ({ ...petit, pieces: { ...petit.pieces, 'hemisphere-gauche': { sommets: 5, lobes } } });
    expect(() => decoderLobes(avec(paires(1, 2)))).toThrow(/incomplets/);
    expect(() => decoderLobes(avec(paires(1, 9)))).toThrow(/incomplets/);
    expect(() => decoderLobes(avec(paires(7, 5)))).toThrow(/inconnu/);
    expect(() => decoderLobes({ ...petit, pieces: { 'hemisphere-gauche': vide } })).toThrow(/absents/);
    expect(() => decoderLobes({ ...petit, lobes: ['occipital', 'frontal'] })).toThrow(/inattendus/);
  });
});

describe('montrer un lobe', () => {
  const etiquettes = decoderLobes(petit);
  it('chaque lobe de la liste a un côté, une couleur à lui, la même à gauche et à droite', () => {
    const lobes = LISTE.filter((p) => p.id.startsWith('lobe-'));
    expect(lobes).toHaveLength(8);
    expect(new Set(lobes.map((p) => p.couleur)).size).toBe(4);
    for (const { id, couleur } of lobes) {
      expect(LISTE.find((p) => p.id === id.replace(/-(gauche|droit)$/, (c) => (c === '-gauche' ? '-droit' : '-gauche')))?.couleur).toBe(couleur);
      expect(new Color(couleur).getHSL({ h: 0, s: 0, l: 0 }).s, 'se détache du rose du cortex').toBeGreaterThan(0.4);
    }
    expect(['lobes', 'lobe-frontal-droit', 'hemisphere-droit', null].map(estUnLobe)).toEqual([true, true, false, false]);
  });
  it('seul l’hémisphère concerné change de couleur', () => {
    expect(masqueDe('lobe-temporal-droit', 'hemisphere-droit').toArray()).toEqual([0, 0, 1, 0]);
    expect(masqueDe('lobe-temporal-droit', 'hemisphere-gauche').toArray()).toEqual([0, 0, 0, 0]);
    expect(masqueDe('lobes', 'hemisphere-gauche').toArray()).toEqual([1, 1, 1, 1]);
    for (const [choix, piece] of [['lobes', 'cervelet-gauche'], ['hippocampe-gauche', 'hemisphere-gauche'], [null, 'hemisphere-gauche']] as const) expect(masqueDe(choix, piece).toArray()).toEqual([0, 0, 0, 0]);
  });
  it('chaque sommet reçoit la part de son lobe, et une pièce sans lobe reste neutre', () => {
    const [cortex, cervelet] = [maille(5), maille(2)];
    marquerLobes(cortex, etiquettes.get('hemisphere-gauche'));
    marquerLobes(cervelet, undefined);
    expect([...cortex.geometry.getAttribute('lobes').array]).toEqual([255, 0, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 0, 0, 0, 255]);
    expect(new Set(cervelet.geometry.getAttribute('lobes').array)).toEqual(new Set([0]));
    expect(() => { marquerLobes(maille(4), etiquettes.get('hemisphere-gauche')); }).toThrow(/ne vont pas avec ce modèle/);
  });
  it('un point touché donne son lobe, et l’insula n’en donne aucun', () => {
    expect([0, 2, 4, -1].map((sommet) => lobeDe('hemisphere-gauche', etiquettes, sommet))).toEqual(['lobe-frontal-gauche', null, 'lobe-occipital-gauche', null]);
    expect(lobeDe('cervelet-gauche', etiquettes, 0)).toBeNull();
  });
  it('la place d’un lobe entoure ses sommets, et ceux-là seulement', () => {
    const mailles = new Map([['hemisphere-gauche', maille(5)]]);
    expect(boiteDuLobe('lobe-frontal-gauche', mailles, etiquettes).max.toArray()).toEqual([3, 4, 5]);
    expect(boiteDuLobe('lobes', mailles, etiquettes).max.toArray()).toEqual([12, 13, 14]);
    expect(boiteDuLobe('lobe-frontal-droit', mailles, etiquettes).isEmpty()).toBe(true);
  });
});
