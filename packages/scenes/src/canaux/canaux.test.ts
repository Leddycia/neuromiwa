import { readFileSync, statSync } from 'node:fs';
import { verifierScene } from '@neuromiwa/engine';
import { Vector3 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { canaux, synapse } from '../index';
import { STRUCTURES } from '../structures';
import { AMBIANTS, ATOMES, CANAUX, ESPACE_FILTRE, LIPIDES, placerAmbiants, placerLipides, PASSAGES, placerPassants, SITES } from './lieux';
import { creerPlateau } from './plateau';
import { creerRythme, CYCLE, ecoule, FIN, FENETRES, JAMAIS, ouverture, PREMIERE, REPLACE, TRAINE } from './rythme';

const racine = new URL('../../../../', import.meta.url);
const manifeste = JSON.parse(readFileSync(new URL('assets/manifest.json', racine), 'utf8')) as { assets: { id: string; fichier: string; octets: number; licence: string; source?: string }[] };
const NOMS = ['sodium', 'potassium', 'nmda'] as const;

describe('scène des canaux', () => {
  it('respecte le contrat, tient dans son budget de poids et suit la synapse', () => {
    expect(verifierScene(canaux)).toEqual([]);
    expect(canaux.echelle).toBeGreaterThan(synapse.echelle);
    const chemins = manifeste.assets.map((a) => a.fichier).filter((f) => f.startsWith('assets/canaux/') || /decor\/(tissu|machine)-/.test(f));
    for (const niveau of ['mobile', 'bureau'] as const) {
      const poids = canaux.fichiers[niveau].map((f) => {
        const chemin = chemins.find((c) => c.endsWith(`/${f.split('/').at(-1) ?? ''}`));
        if (!chemin) throw new Error(`Absent du manifeste : ${f}`);
        return statSync(new URL(chemin, racine)).size;
      });
      expect(poids.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(canaux.budgets[niveau].octets);
    }
  });
  it('les trois structures et leurs auteurs sont cités', () => {
    const modeles = manifeste.assets.filter((a) => a.fichier.startsWith('assets/canaux/'));
    expect(modeles).toHaveLength(2);
    for (const a of modeles) {
      expect(a.octets).toBeLessThan(2e6);
      for (const code of ['6J8E', '9O10', '7EOS']) expect(a.source).toContain(code);
      expect(a.licence).toContain('CC0');
    }
  });
  it('chaque partie a ses données et dit d’où vient sa forme', () => {
    expect(STRUCTURES.canaux?.map((s) => s.id)).toEqual(canaux.points);
    expect(canaux.fidelite).toMatchObject({ sodium: 'reconstruit', potassium: 'reconstruit', nmda: 'reconstruit', filtre: 'mesure', membrane: 'schematique' });
  });
});

describe('le filtre à potassium, atome par atome', () => {
  it('quatre sous-unités identiques entourent un passage à la taille du potassium', () => {
    expect(ATOMES.length % 4).toBe(0);
    const oxygenes = ATOMES.filter((a) => a.element === 'O').map((a) => Math.hypot(a.place.x, a.place.z));
    const plusProche = Math.min(...oxygenes) * 10; // nm
    expect(plusProche).toBeGreaterThan(0.18);
    expect(plusProche).toBeLessThan(0.3);
  });
  it('les places des ions sont dans l’ordre, à environ 0,3 nm l’une de l’autre', () => {
    expect(SITES).toHaveLength(4);
    for (const [i, s] of SITES.slice(1).entries()) expect((s - (SITES[i] ?? 0)) * 10).toBeCloseTo(0.3, 1);
  });
});

describe('les ions', () => {
  it('au repos, deux ions de potassium sont dans le filtre, sur deux places relevées', () => {
    const dansLeFiltre = placerPassants('potassium').map(({ depart, attente }) => PASSAGES.potassium.entree + (attente - depart - PASSAGES.potassium.approche) * PASSAGES.potassium.vitesse)
      .filter((y) => y > (SITES[0] ?? 0) - 0.01 && y < (SITES[3] ?? 0) + 0.01);
    expect(dansLeFiltre).toHaveLength(2);
    for (const y of dansLeFiltre) expect(Math.min(...SITES.map((s) => Math.abs(s - y)))).toBeLessThan(0.003);
  });
  it('à la fermeture, deux autres ont pris exactement leur place : le retour au départ ne se voit pas', () => {
    const [debut, fin] = FENETRES.potassium;
    const { approche, entree, vitesse } = PASSAGES.potassium;
    const hauteur = (t: number, depart: number): number => entree + (t - depart - approche) * vitesse;
    const ions = placerPassants('potassium');
    const avant = ions.filter((i) => i.dejaLa).map((i) => hauteur(i.attente, i.depart));
    const apres = ions.filter((i) => i.reste).map((i) => hauteur(fin - debut, i.depart));
    expect(avant).toHaveLength(3);
    apres.forEach((y, i) => { expect(y).toBeCloseTo(avant[i] ?? 0, 6); });
    expect(ESPACE_FILTRE).toBeCloseTo((SITES[3] ?? 0) - (SITES[1] ?? 0), 2);
  });
  it('le sodium entre, le potassium sort, et chacun passe vraiment', () => {
    expect(PASSAGES.sodium.entree).toBeGreaterThan(PASSAGES.sodium.sortie);
    expect(PASSAGES.nmda.entree).toBeGreaterThan(PASSAGES.nmda.sortie);
    expect(PASSAGES.potassium.entree).toBeLessThan(PASSAGES.potassium.sortie);
    for (const nom of NOMS) {
      const { approche, entree, sortie, vitesse } = PASSAGES[nom];
      const [debut, fin] = FENETRES[nom];
      const duree = approche + Math.abs(sortie - entree) / vitesse;
      expect(placerPassants(nom).filter((i) => fin - debut - i.depart > duree).length).toBeGreaterThanOrEqual(3);
    }
    expect(placerPassants('nmda').map((i) => i.ion)).toEqual(expect.arrayContaining(['sodium', 'calcium']));
  });
  it('des deux côtés, la membrane garde toujours ses ions : plus de sodium dehors, plus de potassium dedans', () => {
    for (const niveau of ['mobile', 'bureau'] as const) {
      const ions = placerAmbiants(niveau);
      expect(ions).toEqual(placerAmbiants(niveau));
      expect(ions).toHaveLength(AMBIANTS[niveau]);
      const compter = (ion: string, dehors: boolean): number => ions.filter((i) => i.ion === ion && i.place.y > 0 === dehors).length;
      expect(compter('sodium', true)).toBeGreaterThan(compter('sodium', false) * 4);
      expect(compter('potassium', false)).toBeGreaterThan(compter('potassium', true) * 4);
      for (const { place } of ions) expect(Math.abs(place.y)).toBeGreaterThan(0.26); // jamais dans la membrane
    }
  });
});

describe('la membrane', () => {
  it('deux couches de lipides, têtes dehors, serrées sans se confondre', () => {
    const lipides = placerLipides('mobile');
    expect(lipides).toHaveLength(LIPIDES.mobile * 2);
    expect(lipides.filter((l) => l.sens > 0)).toHaveLength(LIPIDES.mobile);
    const haut = lipides.filter((l) => l.sens > 0).slice(0, 300);
    for (const [i, a] of haut.entries()) for (const b of haut.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.045);
  });
  it('les trois canaux ne se touchent pas', () => {
    expect(CANAUX.nmda.ecart - CANAUX.sodium.ecart).toBeGreaterThan(CANAUX.nmda.rayon + CANAUX.sodium.rayon);
    expect(CANAUX.potassium.ecart - CANAUX.nmda.ecart).toBeGreaterThan(CANAUX.nmda.rayon + CANAUX.potassium.rayon);
  });
});

describe('le rythme des canaux', () => {
  it('le sodium passe d’abord, puis le potassium, puis le récepteur s’ouvre', () => {
    expect(FENETRES.sodium[0]).toBeLessThan(FENETRES.potassium[0]);
    expect(FENETRES.potassium[0]).toBeGreaterThanOrEqual(FENETRES.sodium[1] - 0.5);
    expect(FENETRES.nmda[0]).toBeGreaterThan(FENETRES.potassium[1]);
    expect(FENETRES.nmda[1]).toBeLessThan(REPLACE);
    expect(REPLACE).toBeLessThan(FIN);
    expect(FIN).toBeLessThan(CYCLE);
  });
  it.each(NOMS)('%s : fermé, ouvert, refermé, sans saut', (nom) => {
    const [debut, fin] = FENETRES[nom];
    expect([ouverture(nom, JAMAIS), ouverture(nom, debut - 0.01), ouverture(nom, (debut + fin) / 2), ouverture(nom, FIN)]).toEqual([0, 0, 1, 0]);
    expect([ecoule(nom, JAMAIS), ecoule(nom, 0), ecoule(nom, FIN)]).toEqual([0, 0, 0]);
    expect(ecoule(nom, REPLACE - 0.01)).toBeCloseTo(fin - debut + TRAINE[nom], 6);
    for (let t = 0; t < REPLACE - 0.05; t += 0.02) {
      expect(Math.abs(ouverture(nom, t + 0.02) - ouverture(nom, t))).toBeLessThan(0.15);
      expect(ecoule(nom, t + 0.02)).toBeGreaterThanOrEqual(ecoule(nom, t));
    }
  });

  const jouer = (anime: boolean, gestes: readonly number[], fin: number): { annonces: readonly string[]; departs: readonly number[] } => {
    const rythme = creerRythme();
    const annonces: string[] = [];
    const departs = new Set<number>();
    for (let t = 0; t <= fin; t += 1 / 30) {
      rythme.suivre(t, anime);
      gestes.filter((g) => g > t - 1 / 30 && g <= t).forEach(() => { rythme.envoyer(t); });
      const age = rythme.age(t);
      if (age < JAMAIS) departs.add(Math.round((t - age) * 10) / 10);
      const lieu = rythme.lieu(t);
      if (annonces.at(-1) !== lieu) annonces.push(lieu);
    }
    return { annonces, departs: [...departs] };
  };
  it('sans geste, les canaux s’ouvrent de temps en temps, et rien n’est annoncé', () => {
    expect(jouer(true, [], CYCLE * 2)).toEqual({ annonces: ['canaux'], departs: [PREMIERE, PREMIERE + CYCLE] });
  });
  it('en mouvement réduit, rien ne part seul, mais le geste est suivi et expliqué étape par étape', () => {
    expect(jouer(false, [], 30).departs).toEqual([]);
    expect(jouer(false, [2], 20)).toMatchObject({ annonces: ['canaux', 'sodium', 'potassium', 'nmda', 'canaux'], departs: [expect.closeTo(2, 1)] });
  });
  it.each([1, 4, 8, 11.8])('à %f s, le geste est suivi d’une explication immédiate, puis d’une ouverture complète', (geste) => {
    const { annonces } = jouer(true, [geste], geste + 0.2);
    expect(annonces).toHaveLength(2);
    expect(jouer(true, [geste], geste + CYCLE * 2).annonces.slice(-4)).toEqual(['sodium', 'potassium', 'nmda', 'canaux']);
  });
  it('des appuis sans arrêt ne coupent jamais une ouverture, et la file ne s’allonge pas', () => {
    const { departs } = jouer(true, Array.from({ length: 40 }, (_, i) => 1 + i / 4), 40);
    for (const [i, d] of departs.slice(1).entries()) expect(d - (departs[i] ?? 0)).toBeGreaterThanOrEqual(FIN - 0.1);
    expect(departs.filter((d) => d > 1 && d < 24)).toHaveLength(1);
  });
  it('un saut dans le temps reprend au bon endroit', () => {
    const rythme = creerRythme();
    for (const t of [0.5, 4000.2, 27, 27.1]) rythme.suivre(t, true);
    expect(rythme.age(27.1)).toBeCloseTo(27.1 - PREMIERE - CYCLE, 6);
    expect(rythme.lieu(27.1)).toBe('canaux');
  });
});

describe('la place des canaux face au visiteur', () => {
  it('ils restent rangés de gauche à droite, d’où que l’on regarde', () => {
    const plateau = creerPlateau();
    for (const [x, y, z] of [[0, 0.1, 1], [1, 0.3, 0], [-0.5, -0.2, -2]] as const) {
      plateau.orienter(new Vector3(x, y, z));
      const rangs = (['sodium', 'nmda', 'potassium'] as const).map((c) => plateau.place(c).dot(plateau.droite));
      expect(rangs).toEqual(rangs.toSorted((a, b) => a - b));
      expect(plateau.droite.dot(plateau.versOeil)).toBeCloseTo(0, 9);
    }
  });
  it('le canal que l’on regarde ne bouge pas quand on tourne autour', () => {
    const plateau = creerPlateau();
    plateau.pivoter(CANAUX.sodium.ecart);
    const avant = plateau.place('sodium');
    plateau.orienter(new Vector3(1, 0, 0.2));
    expect(plateau.place('sodium').distanceTo(avant)).toBeCloseTo(0, 9);
    const autre = plateau.place('potassium');
    plateau.pivoter(CANAUX.potassium.ecart);
    expect(plateau.place('potassium').distanceTo(autre)).toBeCloseTo(0, 9);
  });
  it('un point entre deux canaux peut être regardé lui aussi : il reste au même endroit', () => { // sinon le cadrage se perd quand l'écran tourne
    const plateau = creerPlateau();
    plateau.pivoter(0.53);
    const avant = plateau.point(0.53);
    for (const [x, z] of [[1, 0.2], [-0.4, -1]] as const) {
      plateau.orienter(new Vector3(x, 0, z));
      expect(plateau.point(0.53).distanceTo(avant)).toBeCloseTo(0, 9);
    }
  });
  it('vu d’aplomb, rien ne tourne', () => {
    const plateau = creerPlateau();
    plateau.orienter(new Vector3(0, 1, 0));
    expect(plateau.droite.toArray()).toEqual([1, 0, 0]);
  });
});
