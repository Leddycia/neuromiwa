import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { avancer, ETAPES, ETAPE_MS, enCours, envoyer, imageDe, lieuDe, NOMS, type Envoi } from './essai';
import { ARRIVEE, FIN, LIEUX, REPONSE } from './rythme';

const manifeste = JSON.parse(readFileSync(new URL('../../../../assets/manifest.json', import.meta.url), 'utf8')) as { assets: { id: string; octets: number }[] };
const derouler = (depart: Envoi, fois: number): Envoi => Array.from({ length: fois }).reduce<Envoi>((e) => avancer(e), depart);

describe('la transmission en images', () => {
  it('suit l’ordre de la scène en 3D, et chaque étape montre ce qu’elle annonce', () => {
    const ages = ETAPES.map((e) => e.age);
    expect(ages).toEqual(ages.toSorted((a, b) => a - b));
    for (const { id, age } of ETAPES) expect(age >= ARRIVEE, id).toBe(!['depart', 'arrivee'].includes(id));
    expect(ETAPES.find((e) => e.id === 'reponse')?.age).toBeGreaterThan(REPONSE);
    expect(ages.at(-1)).toBeLessThan(FIN);
  });
  it('chaque étape a ses deux images, légères', () => {
    for (const nom of NOMS) for (const suffixe of ['', '-etroite']) {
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
    expect(ETAPES.map((_, i) => imageDe(derouler(depart, i)))).toEqual(NOMS);
    const fini = derouler(depart, ETAPES.length);
    expect(imageDe(fini)).toBeNull();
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
    expect(imageDe(insiste)).toBe(imageDe(milieu));
    const suivante = derouler(insiste, ETAPES.length - 2);
    expect(imageDe(suivante)).toBe(NOMS[0]);
    expect(imageDe(derouler(suivante, ETAPES.length))).toBeNull();
  });
  it('une fois la transmission finie, un nouvel appui repart du début', () => {
    expect(imageDe(envoyer(derouler(envoyer(null), ETAPES.length)))).toBe(NOMS[0]);
  });
});
