import { readFileSync } from 'node:fs';
import { Box3, Color, Ray, Scene, Vector3, type Mesh } from 'three/webgpu';
import { bool, uniform } from 'three/tsl';
import type { Contexte } from '@neuromiwa/engine';
import { describe, expect, it } from 'vitest';
import { creerTubes, decoderArteres, type FichierArteres } from './arteres';
import type { Decor } from './decor';
import { creerRubans, decoderFaisceaux, type FichierFaisceaux } from './faisceaux';
import { creerFils, reunir } from './fils';
import LISTE from './pieces.json';

const dossier = new URL('../../../../essais/l3-cerveau-complet/modeles/', import.meta.url);
const lire = (nom: string): unknown => JSON.parse(readFileSync(new URL(nom, dossier), 'utf8'));
const faisceaux = decoderFaisceaux(lire('faisceaux.json') as FichierFaisceaux);
const arteres = decoderArteres(lire('arteres.json') as FichierArteres);
const pointsDe = (id: string): readonly Vector3[] => faisceaux.find((f) => f.id === id)?.fibres.flat() ?? [];

const creer = (): { scene: Scene; affichage: ReturnType<typeof creerFils>; maille: Mesh } => {
  const scene = new Scene();
  const contexte = { scene, niveau: 'bureau', temps: uniform(0), vivant: uniform(1) } as unknown as Contexte;
  const affichage = creerFils(contexte, { chair: bool(true) } as unknown as Decor, faisceaux, arteres);
  return { scene, affichage, maille: scene.children[0] as Mesh };
};

describe('une seule forme pour tout', () => {
  it('chaque groupe garde ses propres sommets', () => {
    const triangle = { places: [0, 0, 0, 1, 0, 0, 0, 1, 0], sens: Array<number>(9).fill(0), reperes: Array<number>(12).fill(0), index: [0, 1, 2] };
    const { forme, debuts } = reunir([triangle, triangle]);
    expect([[...forme.index?.array ?? []], debuts]).toEqual([[0, 1, 2, 3, 4, 5], [0, 3]]);
    expect(forme.getAttribute('position').count).toBe(6);
  });
});

describe('choisir un faisceau de fibres', () => {
  it('rien ne se voit avant le choix, puis une seule tranche est dessinée', () => {
    const { affichage, maille } = creer();
    const afficher = maille.onAfterRender as () => void;
    affichage.isoler(null); // le site le demande avant la première image
    expect([maille.visible, maille.scale.x], 'préparé sans se voir').toEqual([true, 0]);
    afficher();
    expect(maille.visible).toBe(false);
    affichage.isoler('cingulum-droit');
    expect([maille.visible, maille.scale.x]).toEqual([true, 1]);
    expect(maille.geometry.drawRange).toEqual({ start: creerRubans(faisceaux).tranches.get('cingulum-droit')?.debut, count: creerRubans(faisceaux).tranches.get('cingulum-droit')?.nombre });
    affichage.isoler('thalamus-droit');
    expect(maille.visible).toBe(false);
  });
  it('un toucher près d’une fibre la désigne, un toucher à côté non', () => {
    const { affichage } = creer();
    const cible = pointsDe('cingulum-droit')[12] ?? new Vector3();
    const vers = (x: number): Ray => new Ray(new Vector3(0.4 + x, cible.y, cible.z), new Vector3(-1, 0, 0));
    expect(affichage.viser(vers(0))).toBeNull(); // pas encore choisi
    affichage.isoler('cingulum-droit');
    expect(affichage.viser(vers(0))).toBe('cingulum-droit');
    expect(affichage.viser(new Ray(new Vector3(0.4, 0.2, 0), new Vector3(-1, 0, 0)))).toBeNull();
  });
  it('donne la place de chaque faisceau, et rend tout ce qu’il a pris', () => {
    const { scene, affichage } = creer();
    expect(affichage.boite('corps-calleux')?.getSize(new Vector3()).z).toBeGreaterThan(0.1);
    expect([affichage.boite('thalamus-droit'), affichage.boite(null)]).toEqual([null, null]);
    expect(affichage.boite('corps-calleux')).toBeInstanceOf(Box3);
    affichage.liberer();
    expect(scene.children).toHaveLength(0);
  });
  it('chaque faisceau et chaque artère a une couleur lisible', () => {
    for (const { couleur } of LISTE.filter((p) => ['faisceau', 'artere'].includes(p.famille))) expect(new Color(couleur).getHSL({ h: 0, s: 0, l: 0 }).l).toBeGreaterThan(0.4);
  });
});

describe('choisir une artère', () => {
  it('tout l’arbre reste dessiné autour de l’artère choisie, à la suite des fibres', () => {
    const { affichage, maille } = creer();
    const fibres = creerRubans(faisceaux).amas.index.length;
    for (const id of ['arteres', 'artere-cerebrale-moyenne-gauche']) {
      affichage.isoler(id);
      expect(maille.visible).toBe(true);
      expect(maille.geometry.drawRange).toEqual({ start: fibres, count: creerTubes(arteres, 10).tranche.nombre });
    }
    expect(affichage.triangles).toBe((maille.geometry.index?.count ?? 0) / 3);
  });
  it('un toucher désigne l’artère touchée, pas celle qui est choisie', () => {
    const { affichage } = creer();
    const droite = arteres.find((m) => m.id === 'artere-cerebrale-moyenne-droite')?.places.at(-1) ?? new Vector3();
    const vers = new Ray(new Vector3(0.4, droite.y, droite.z), new Vector3(-1, 0, 0));
    expect(affichage.viser(vers)).toBeNull();
    affichage.isoler('artere-cerebrale-moyenne-gauche');
    expect(affichage.viser(vers)).toBe('artere-cerebrale-moyenne-droite');
    expect(affichage.viser(new Ray(new Vector3(0.4, 0.2, 0), new Vector3(-1, 0, 0)))).toBeNull();
  });
  it('la place d’une artère est la sienne, celle de l’ensemble contient tout', () => {
    const { affichage } = creer();
    const [ensemble, gauche] = [affichage.boite('arteres'), affichage.boite('artere-cerebrale-moyenne-gauche')];
    expect(gauche && ensemble?.containsBox(gauche)).toBe(true);
    expect(gauche?.max.x).toBeLessThan(0);
  });
});
