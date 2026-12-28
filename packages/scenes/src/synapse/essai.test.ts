import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ETAPES, ETAPE_MS, JEUX, lieuDe, nomsDe, reposDe } from './essai';
import { imageDuJeu, type Envoi } from '../suite';
import { DEPART, FORCES, type Force } from './force';
import { ARRIVEE, FIN, LIEUX, REPONSE } from './rythme';

const manifeste = JSON.parse(readFileSync(new URL('../../../../assets/manifest.json', import.meta.url), 'utf8')) as { assets: { id: string; octets: number }[] };
const NOMS = nomsDe(DEPART);
const { avancer, enCours, envoyer, oublierFinie } = JEUX[DEPART];
const imageDe = (envoi: Envoi | null, force: Force): string | null => imageDuJeu(JEUX[force], envoi);
const derouler = (depart: Envoi, fois: number): Envoi => Array.from({ length: fois }).reduce<Envoi>((e) => avancer(e), depart);

describe('la transmission en images', () => {
  it('suit l’ordre de la scène en 3D, et chaque étape montre ce qu’elle annonce', () => {
    const ages = ETAPES.map((e) => e.age);
    expect(ages).toEqual(ages.toSorted((a, b) => a - b));
    for (const { id, age } of ETAPES) expect(age >= ARRIVEE, id).toBe(!['depart', 'arrivee'].includes(id));
    expect(ETAPES.find((e) => e.id === 'reponse')?.age).toBeGreaterThan(REPONSE);
    expect(ages.at(-1)).toBeLessThan(FIN);
  });
  it('chaque force a ses images, celles du réglage de départ gardent leur nom', () => {
    expect(NOMS).toEqual(ETAPES.map((e) => `transmission-${e.id}`));
    expect(FORCES.map(reposDe)).toEqual(['transmission-repos-faible', null, 'transmission-repos-forte']); // au départ, l'image générale de la synapse suffit
    expect(new Set(FORCES.flatMap(nomsDe)).size).toBe(ETAPES.length * FORCES.length);
    for (const force of FORCES) expect(ETAPES.map((_, i) => imageDe(derouler(envoyer(null), i), force))).toEqual(nomsDe(force));
  });
  it('chaque étape a ses deux images, légères', () => {
    for (const nom of FORCES.flatMap((f) => [...nomsDe(f), reposDe(f)]).filter((n) => n !== null)) for (const suffixe of ['', '-etroite']) {
      const image = manifeste.assets.find((a) => a.id === `legere-${nom}${suffixe}`);
      expect(image, `${nom}${suffixe}`).toBeDefined();
      expect(image?.octets).toBeLessThan(60_000);
    }
  });
  it('ne change jamais plus d’une fois par seconde : aucun risque de clignotement', () => { expect(ETAPE_MS).toBeGreaterThanOrEqual(1000); });
});

describe('le geste de la synapse sans 3D', () => {
  it('montre chaque étape une fois, puis rend l’image au repos en gardant l’explication', () => {
    const depart = envoyer(null);
    expect(ETAPES.map((_, i) => imageDe(derouler(depart, i), DEPART))).toEqual(NOMS);
    const fini = derouler(depart, ETAPES.length);
    expect(imageDe(fini, DEPART)).toBeNull();
    expect(enCours(fini)).toBe(false);
    expect(lieuDe(fini)).toBe('liberation');
    expect(avancer(fini)).toEqual(fini);
  });
  it('annonce l’arrivée, puis la libération, avec les mots de la scène en 3D', () => {
    const lieux = ETAPES.map((_, i) => lieuDe(derouler(envoyer(null), i)));
    expect(lieux).toEqual(['arrivee', 'arrivee', 'liberation', 'liberation', 'liberation', 'liberation']);
    for (const lieu of lieux) expect(LIEUX).toContain(lieu);
  });
  it('un appui pendant la transmission en prépare une seule autre, sans couper celle qui passe', () => {
    const milieu = derouler(envoyer(null), 2);
    const insiste = envoyer(envoyer(envoyer(milieu)));
    expect(imageDe(insiste, DEPART)).toBe(imageDe(milieu, DEPART));
    const suivante = derouler(insiste, ETAPES.length - 2);
    expect(imageDe(suivante, DEPART)).toBe(NOMS[0]);
    expect(imageDe(derouler(suivante, ETAPES.length), DEPART)).toBeNull();
  });
  it('changer la force oublie une transmission finie, dont l’explication ne revient plus, sans couper celle qui passe', () => {
    const milieu = derouler(envoyer(null), 2);
    expect(oublierFinie(milieu)).toBe(milieu);
    expect([oublierFinie(derouler(envoyer(null), ETAPES.length)), oublierFinie(null)]).toEqual([null, null]);
  });
  it('une fois la transmission finie, un nouvel appui repart du début', () => {
    expect(imageDe(envoyer(derouler(envoyer(null), ETAPES.length)), DEPART)).toBe(NOMS[0]);
  });
});
