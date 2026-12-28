import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { imageDuJeu, type Envoi } from '../suite';
import { ETAPES, JEU } from './essai';
import { FENETRES, FIN, GLUTAMATE, LIEUX } from './rythme';

const manifeste = JSON.parse(readFileSync(new URL('../../../../assets/manifest.json', import.meta.url), 'utf8')) as { assets: { id: string; octets: number }[] };
const derouler = (depart: Envoi, fois: number): Envoi => Array.from({ length: fois }).reduce<Envoi>((e) => JEU.avancer(e), depart);

describe('le geste des canaux sans 3D', () => {
  it('chaque image est prise pendant que son canal est ouvert', () => {
    for (const { id, age } of ETAPES) {
      const [debut, fin] = id === 'glutamate' ? GLUTAMATE : FENETRES[id as keyof typeof FENETRES];
      expect(age, id).toBeGreaterThan(debut);
      expect(age, id).toBeLessThan(fin);
      expect(age).toBeLessThan(FIN);
    }
  });
  it('montre chaque étape une fois, avec les mots de la scène en 3D, puis garde la dernière explication', () => {
    const depart = JEU.envoyer(null);
    expect(ETAPES.map((_, i) => imageDuJeu(JEU, derouler(depart, i)))).toEqual(JEU.images);
    expect(ETAPES.map((_, i) => JEU.lieuDe(derouler(depart, i)))).toEqual(['sodium', 'potassium', 'nmda', 'nmda']);
    const fini = derouler(depart, ETAPES.length);
    expect([imageDuJeu(JEU, fini), JEU.enCours(fini), JEU.lieuDe(fini)]).toEqual([null, false, 'nmda']);
    for (let i = 0; i <= ETAPES.length; i += 1) expect(LIEUX).toContain(JEU.lieuDe(derouler(depart, i)));
  });
  it('des appuis répétés préparent un seul autre départ', () => {
    const insiste = JEU.envoyer(JEU.envoyer(derouler(JEU.envoyer(null), 1)));
    const suivant = derouler(insiste, ETAPES.length - 1);
    expect(imageDuJeu(JEU, suivant)).toBe(JEU.images[0]);
    expect(imageDuJeu(JEU, derouler(suivant, ETAPES.length))).toBeNull();
  });
  it('chaque étape a ses deux images, légères', () => {
    for (const nom of JEU.images) for (const suffixe of ['', '-etroite']) expect(manifeste.assets.find((a) => a.id === `legere-${nom}${suffixe}`)?.octets, `${nom}${suffixe}`).toBeLessThan(110_000);
  });
});
