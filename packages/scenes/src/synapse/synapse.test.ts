import { readFileSync, statSync } from 'node:fs';
import { verifierScene } from '@neuromiwa/engine';
import { describe, expect, it } from 'vitest';
import { synapse } from '../index';
import { STRUCTURES } from '../structures';
import { NOMBRES } from './acteurs';
import { ARRIMEES, DEBOUT, FENTE, hauteurDeLaFente, OUVERTURES, placerMolecules, RAYON_VESICULE, RECEPTEURS, redresser, retardsDe, VESICULES, voieDe } from './lieux';
import { ARRIVEE, creerRythme, FIN, JAMAIS, VOIES } from './rythme';

const racine = new URL('../../../../', import.meta.url);
const manifeste = JSON.parse(readFileSync(new URL('assets/manifest.json', racine), 'utf8')) as { assets: { id: string; fichier: string; octets: number; licence: string; source?: string }[] };
const DEMI_FENTE = 0.008;
const modeles = manifeste.assets.filter((a) => a.fichier.startsWith('assets/synapse/'));

describe('scène de la synapse', () => {
  it('respecte le contrat et tient dans son budget de poids', () => {
    expect(verifierScene(synapse)).toEqual([]);
    const chemins = manifeste.assets.map((a) => a.fichier).filter((f) => f.startsWith('assets/synapse/') || /decor\/(tissu|machine)-/.test(f));
    for (const niveau of ['mobile', 'bureau'] as const) {
      const poids = synapse.fichiers[niveau].map((f) => {
        const chemin = chemins.find((c) => c.endsWith(`/${f.split('/').at(-1) ?? ''}`));
        if (!chemin) throw new Error(`Absent du manifeste : ${f}`);
        return statSync(new URL(chemin, racine)).size;
      });
      expect(poids.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(synapse.budgets[niveau].octets);
    }
  });
  it('le modèle pèse moins de 2 Mo, et la licence du relevé est citée', () => {
    expect(modeles).toHaveLength(2);
    for (const a of modeles) {
      expect(a.octets).toBeLessThan(2e6);
      expect(`${a.licence} ${a.source}`).toMatch(/CC BY 4\.0.*H01.*10\.1126\/science\.adk4858/);
    }
  });
  it('chaque partie a ses données et dit si elle est relevée ou dessinée', () => {
    expect(STRUCTURES.synapse?.map((s) => s.id)).toEqual(synapse.points);
    expect(synapse.fidelite).toMatchObject({ bouton: 'reconstruit', epine: 'reconstruit', fente: 'reconstruit', vesicules: 'schematique', recepteurs: 'schematique' });
  });
});

describe('places relevées', () => {
  it('les vésicules ne se touchent pas, et les premières sont accolées à la membrane, tournées vers la fente', () => {
    for (const [i, a] of VESICULES.entries()) for (const b of VESICULES.slice(i + 1)) expect(a.distanceTo(b)).toBeGreaterThan(RAYON_VESICULE * 2);
    expect(OUVERTURES).toHaveLength(ARRIMEES);
    for (const sens of OUVERTURES) expect([sens.length(), sens.y < 0]).toEqual([expect.closeTo(1, 2), true]);
    expect(NOMBRES.mobile.vesicules).toBeLessThan(NOMBRES.bureau.vesicules);
    expect(Array.from({ length: VOIES }, (_, voie) => VESICULES.filter((__, i) => voieDe(i) === voie).length)).toEqual(Array.from({ length: VOIES }, () => ARRIMEES / VOIES));
  });
  it('les récepteurs se dressent sur l’épine, face au bouton', () => {
    expect(DEBOUT).toHaveLength(RECEPTEURS.length);
    for (const sens of DEBOUT) {
      expect(sens.y).toBeGreaterThan(0);
      expect(redresser(sens).length()).toBeCloseTo(1);
    }
    expect(FENTE.length).toBeGreaterThan(20);
  });
  it('chaque molécule va du bouton vers un récepteur, toujours la même', () => {
    const molecules = placerMolecules(NOMBRES.mobile.molecules);
    expect(molecules).toHaveLength(ARRIMEES * NOMBRES.mobile.molecules);
    expect(molecules).toEqual(placerMolecules(NOMBRES.mobile.molecules));
    for (const m of molecules) expect(Math.min(...RECEPTEURS.map((r) => r.distanceTo(m.arrivee)))).toBeLessThan(0.03);
  });
  it('à mi-route, chaque molécule est au milieu de la fente, et non dans une membrane', () => {
    // La hauteur calculée d'après les récepteurs tombe juste sur les points de la fente, relevés à part.
    const pres = FENTE.filter((p) => RECEPTEURS.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < 0.03));
    expect(pres.length).toBeGreaterThan(8);
    for (const p of pres) expect(Math.abs(hauteurDeLaFente(p.x, p.z) - p.y)).toBeLessThan(DEMI_FENTE);
    for (const { depart, detour, arrivee } of placerMolecules(NOMBRES.mobile.molecules)) {
      const milieu = depart.clone().multiplyScalar(0.25).addScaledVector(detour, 0.5).addScaledVector(arrivee, 0.25);
      expect(milieu.y).toBeCloseTo(hauteurDeLaFente(milieu.x, milieu.z), 6);
    }
  });
  it('un récepteur attend la première molécule qui l’atteint, ou ne répond pas', () => {
    const molecules = placerMolecules(NOMBRES.mobile.molecules);
    const retards = RECEPTEURS.map((r) => retardsDe(r, molecules));
    expect(retards.every((r) => r.length === VOIES)).toBe(true);
    expect(retards.flat().filter((r) => r !== null).every((r) => r >= 0 && r < 1)).toBe(true);
    for (let voie = 0; voie < VOIES; voie += 1) expect(retards.some((r) => r[voie] !== null)).toBe(true);
    const [premier] = RECEPTEURS;
    if (!premier) throw new Error('Aucun récepteur');
    expect(retardsDe(premier, [])).toEqual(Array.from({ length: VOIES }, () => null));
  });
});

describe('rythme de la synapse', () => {
  // Rejoue la page image par image : les annonces, et les instants où une impulsion part.
  const jouer = (anime: boolean, gestes: readonly number[], fin: number): { annonces: readonly string[]; departs: readonly number[] } => {
    const rythme = creerRythme();
    const annonces: string[] = [];
    const departs = new Set<number>();
    for (let t = 0; t <= fin; t += 1 / 30) {
      rythme.suivre(t, anime);
      gestes.filter((g) => g > t - 1 / 30 && g <= t).forEach(() => { rythme.envoyer(t); });
      for (let voie = 0; voie < VOIES; voie += 1) { const age = rythme.age(voie, t); if (age < JAMAIS) departs.add(Math.round((t - age) * 100) / 100); }
      const lieu = rythme.lieu(t);
      if (annonces.at(-1) !== lieu) annonces.push(lieu);
    }
    return { annonces, departs: [...departs].toSorted((a, b) => a - b) };
  };
  it('sans geste, une transmission passe de temps en temps, et rien n’est annoncé', () => {
    const { annonces, departs } = jouer(true, [], 24);
    expect(annonces).toEqual(['synapse']);
    expect(departs).toHaveLength(4);
  });
  it('en mouvement réduit, rien ne part seul, mais le geste du visiteur est suivi', () => {
    expect(jouer(false, [], 24).departs).toEqual([]);
    expect(jouer(false, [2], 14)).toMatchObject({ annonces: ['synapse', 'arrivee', 'liberation', 'synapse'], departs: [expect.closeTo(2, 1)] });
  });
  it.each([0.1, 0.8, 1.5, 3, 5, 6.9])('à %f s, un seul geste suffit toujours, et son effet est annoncé quand il arrive', (geste) => {
    const { annonces, departs } = jouer(true, [geste], geste + 4);
    expect(annonces).toEqual(['synapse', 'arrivee', 'liberation']);
    expect(departs.some((d) => d >= geste - 0.05 && d < geste + 1.2)).toBe(true);
  });
  it('des appuis sans arrêt ne font jamais clignoter la synapse, et la file ne s’allonge pas', () => {
    const gestes = Array.from({ length: 48 }, (_, i) => 1 + i / 4);
    const { departs } = jouer(true, gestes, 24);
    for (const [i, d] of departs.slice(1).entries()) expect(d - (departs[i] ?? 0)).toBeGreaterThan(0.85);
    expect(departs.filter((d) => d > 13 + FIN)).toHaveLength(0);
  });
  it('après un saut dans le temps, le geste d’avant n’est plus annoncé', () => {
    const rythme = creerRythme();
    rythme.suivre(1, true);
    rythme.envoyer(1);
    rythme.suivre(1.1, true);
    expect(rythme.lieu(1.1)).toBe('arrivee');
    rythme.suivre(6, true); // le visiteur est passé par le neurone
    expect(rythme.lieu(6)).toBe('synapse');
  });
  it('un saut dans le temps reprend au bon endroit', () => {
    const rythme = creerRythme();
    for (const t of [0.5, 4000.2, 12, 12.1]) rythme.suivre(t, true);
    expect(rythme.lieu(12.1)).toBe('synapse');
    expect(Array.from({ length: VOIES }, (_, v) => rythme.age(v, 12.1)).filter((a) => a < JAMAIS)).toEqual([expect.closeTo(4.6, 1)]);
    expect(ARRIVEE).toBeLessThan(FIN);
  });
});
