import { cartesPour, LANGUES } from '@neuromiwa/content';
import { calculer, DEPART, type Reglage } from '@neuromiwa/scenes/calcul';
import { FORCES } from '@neuromiwa/scenes/force';
import { STRUCTURES } from '@neuromiwa/scenes/structures';
import { describe, expect, it } from 'vitest';
import { adresse, lirePoint, lireScene, traduire } from './adresses';
import { detailsDe } from './details';
import { autresLangues, langueConnue } from './langue';
import { mondesPour } from './mondes';
import { ecrireCalcul, nombre } from './nombre';
import { decoder } from './preferences';
import { echellesAutour, SCENES } from './registre';
import { TEXTES, textesPour } from './textes';

describe('adresses', () => {
  it('forme, lit et traduit une adresse', () => {
    expect([adresse('fr'), adresse('ht', 'cerveau'), adresse('en', 'cerveau', 'thalamus-droit')]).toEqual(['/fr/', '/ht/cerveau/', '/en/cerveau/thalamus-droit/']);
    expect(lirePoint('/fr/cerveau/thalamus-droit/', ['thalamus-droit'])).toBe('thalamus-droit');
    expect(lirePoint('/fr/cerveau/inconnu/', ['thalamus-droit'])).toBeNull();
    expect(lirePoint('/fr/cerveau/', ['thalamus-droit'])).toBeNull();
    expect(['/fr/neurone/axone/', '/fr/inconnue/', '/fr/'].map((c) => lireScene(c, ['cerveau', 'neurone'], 'cerveau'))).toEqual(['neurone', 'cerveau', 'cerveau']);
    expect(traduire('/fr/cerveau/thalamus-droit/', 'ht')).toBe('/ht/cerveau/thalamus-droit/');
    expect(autresLangues('/fr/')?.languages).toEqual({ fr: '/fr/', ht: '/ht/', en: '/en/', 'x-default': '/en/' });
  });
  it('refuse une langue inconnue', () => { expect(() => langueConnue('de')).toThrow(/inconnue/); });
});

describe('scènes et textes', () => {
  it('le registre, les données et les fiches parlent des mêmes structures', () => {
    expect(SCENES.map((s) => s.id).toSorted()).toEqual(Object.keys(STRUCTURES).toSorted());
    for (const s of SCENES) {
      expect(STRUCTURES[s.id]?.map((x) => [x.id, x.fidelite])).toEqual(s.points.map((p) => [p, s.fidelite[p]]));
      for (const langue of LANGUES) expect(cartesPour(s.points, langue, 'preversion')).toHaveLength(s.points.length);
    }
  });
  it.each(LANGUES)('chaque scène et chaque lieu a son texte en « %s »', (langue) => {
    for (const s of SCENES) {
      expect(TEXTES[langue].scenes[s.id]).toBeTruthy();
      for (const l of s.lieux) expect(TEXTES[langue].lieux[l]).toBeTruthy();
    }
    for (const l of ['plongee-cortex', 'remontee-cortex', 'couches', 'plongee-neurone', 'plongee-synapse', 'plongee-canaux', 'remontee-synapse', 'remontee-neurone', 'remontee-cerveau', 'echec']) expect(TEXTES[langue].lieux[l]).toBeTruthy();
    for (const p of ['cerveau-cortex', 'cerveau-neurone', 'neurone-synapse']) expect(TEXTES[langue].passages[p]).toBeTruthy();
    for (const s of ['cerveau', 'cortex', 'neurone', 'synapse', 'canaux']) for (const liste of [TEXTES[langue].signaux, TEXTES[langue].reglages.credits, TEXTES[langue].reglages.illustrations]) expect(liste[s]).toBeTruthy();
    const { explications } = TEXTES[langue];
    expect(Object.keys(explications)).toEqual(['somme', 'impulsion', 'arrivee', 'liberation', 'sodium', 'potassium', 'nmda']); // ce que l'on explique au moment où le visiteur le déclenche
    for (const [cle, phrase] of Object.entries(explications)) { expect(SCENES.some((s) => s.lieux.includes(cle))).toBe(true); expect(phrase.split(/\s+/).length).toBeLessThanOrEqual(42); }
    expect(TEXTES[langue].reglages.credits.neurone).toMatch(/Molnár.*NeuroMorpho\.Org.*107146.*CC BY 4\.0/); // demandé par la licence du tracé
    expect(TEXTES[langue].reglages.credits.synapse).toMatch(/H01.*Shapson.Coe.*CC BY 4\.0/); // et par celle du relevé
    expect(TEXTES[langue].reglages.credits.canaux).toMatch(/CC0.*6J8E.*Pan et al\..*9O10.*MacKinnon.*7EOS.*Wang et al\./); // les auteurs sont cités, même sans obligation
    expect(TEXTES[langue].carte.volume).toContain('{v}');
  });
  it.each(LANGUES)('la force de la synapse a ses mots en « %s », courts, sans promettre une mesure', (langue) => {
    const { titre, court, poids, noms, textes } = TEXTES[langue].force;
    for (const liste of [noms, textes]) expect(Object.keys(liste)).toEqual(FORCES);
    expect(poids).toContain('{v}');
    expect(`${titre}${court}${poids}`).not.toContain('='); // une synapse n'est pas un poids
    for (const phrase of Object.values(textes)) expect(phrase.split(/\s+/).length).toBeLessThanOrEqual(34); // sur téléphone, l'explication s'arrête sous la fente
    expect(textes.moyenne).toMatch(/mesuré|mezire|measured/); // le nombre de récepteurs est choisi pour l'image
  });
  it.each(LANGUES)('le neurone artificiel a ses mots en « %s », et le calcul s’écrit en entier', (langue) => {
    const { bouton, entree, poids, resultat, note } = TEXTES[langue].neuroneIA;
    expect(bouton.length).toBeLessThanOrEqual(15); // sur téléphone, à côté du geste
    for (const nom of [entree, poids]) expect(nom).toContain('{n}');
    expect(resultat).toContain('{v}');
    expect(note).toMatch(/biais|bias/); // l'exemple est simplifié, et il le dit
    const lisible = (reglage: Reglage): string => ecrireCalcul(langue, reglage, calculer(reglage).somme).replaceAll('\u00a0', ' ');
    const attendu = ['0,8 × 0,9 + 0,5 × 0,4 − 0,6 × 0,7 = 0,50', '−1,0 × 1,0 + 0,0 × 0,0 + 0,2 × 0,1 = −0,98'].map((t) => (langue === 'en' ? t.replaceAll(',', '.') : t));
    expect([lisible(DEPART), lisible([{ valeur: 1, poids: -1 }, { valeur: 0, poids: 0 }, { valeur: 0.2, poids: 0.1 }])]).toEqual(attendu);
    expect(mondesPour('neurone', langue, 'preversion').neurone?.sourcesIA.map((s) => s.id)).toEqual(['S85']);
  });
  it.each(LANGUES)('chaque échelle a ses cartes, ses textes longs et ses comparaisons en « %s »', (langue) => {
    const mondes = mondesPour('cerveau', langue, 'preversion');
    expect(Object.keys(mondes)).toEqual(['cerveau', 'cortex', 'neurone', 'synapse', 'canaux']);
    expect(Object.values(mondes).map((m) => [m.comparaisons.length, m.couches.length > 0])).toEqual([[4, true], [1, false], [2, false], [2, false], [1, false]]);
    expect(Object.values(mondes).map((m) => m.eclairages.map((e) => e.id))).toEqual([['femmes-et-hommes'], [], [], [], []]);
    for (const m of Object.values(mondes)) expect(Object.keys(m.suites)).toEqual(m.fiches.map((f) => f.id));
    expect(Object.keys(mondesPour('temoin', langue, 'preversion'))).toEqual(['temoin']);
  });
  it('la scène témoin ne se traverse pas', () => {
    expect(SCENES.map((s) => echellesAutour(s).map((e) => e.id))).toEqual([['temoin'], ...Array.from({ length: 5 }, () => ['cerveau', 'cortex', 'neurone', 'synapse', 'canaux'])]);
  });
  it('une carte dit la mesure et l’origine de la forme', () => {
    const [axone, epines] = ['axone', 'epines'].map((id) => STRUCTURES.neurone?.find((s) => s.id === id));
    const thalamus = STRUCTURES.cerveau?.find((s) => s.id.startsWith('thalamus'));
    if (!axone || !epines || !thalamus) throw new Error('Structures absentes');
    expect(detailsDe('neurone', axone, 'fr', TEXTES.fr)).toEqual([TEXTES.fr.carte.longueur.replace('{v}', '23,9'), TEXTES.fr.carte.releve.neurone]);
    expect(detailsDe('neurone', epines, 'en', TEXTES.en)).toEqual([TEXTES.en.carte.schematique.neurone]);
    expect(['bouton', 'fente'].map((id) => detailsDe('synapse', { id, couleur: '#fff', fidelite: 'reconstruit' }, 'fr', TEXTES.fr))).toEqual([[TEXTES.fr.carte.releve.synapse], [TEXTES.fr.carte.releve['synapse-fente']]]); // la largeur de la fente n'est pas relevée
    const origines = ['corps-calleux', 'arteres', 'artere-cerebrale-moyenne-gauche'].map((id) => STRUCTURES.cerveau?.filter((s) => s.id === id).flatMap((s) => detailsDe('cerveau', s, 'fr', TEXTES.fr)));
    expect(origines).toEqual([[TEXTES.fr.carte.releve.cerveau], [TEXTES.fr.carte.releve['cerveau-artere']], [TEXTES.fr.carte.releve['cerveau-artere']]]);
    expect(STRUCTURES.canaux?.map((s) => detailsDe('canaux', s, 'fr', TEXTES.fr))).toEqual([...Array.from({ length: 3 }, () => [TEXTES.fr.carte.releve.canaux]), [TEXTES.fr.carte.releve['canaux-filtre']], [TEXTES.fr.carte.schematique.canaux]]);
    expect(detailsDe('cerveau', thalamus, 'ht', TEXTES.ht)).toHaveLength(2);
    expect(detailsDe('cerveau', thalamus, 'ht', TEXTES.ht)[1]).toBe(TEXTES.ht.carte.reconstruit);
  });
  it.each(LANGUES)('une interface non relue en « %s » ne part pas en ligne', (langue) => {
    expect(textesPour(langue, 'preversion')).toBe(TEXTES[langue]);
    expect(JSON.stringify(TEXTES[langue]).replaceAll('ReLU', '')).not.toMatch(/brouillon|relire|relu\b|provisoire|pwovizwa|draft|preview/i); // l'état des textes ne se montre pas ; ReLU est le nom d'une règle de calcul
    expect(() => textesPour(langue, 'en-ligne')).toThrow(/pas relue/);
  });
  it('écrit les nombres selon la langue', () => { expect([nombre('fr', 3.54, 1), nombre('ht', 3.54, 1), nombre('en', 3.54, 1), nombre('fr', 5)]).toEqual(['3,5', '3,5', '3.5', '5']); });
});

describe('préférences du visiteur', () => {
  it.each([null, '', 'abc', 'null', '{"image":"pirate","mouvement":3}'])('%s revient au réglage de départ', (brut) => { expect(decoder(brut)).toEqual({ image: 'auto', mouvement: 'appareil', inclinaison: false, entreeVue: false, guideVu: false, quiz: [] }); });
  it('garde l’inclinaison choisie', () => { expect(decoder('{"inclinaison":true}').inclinaison).toBe(true); });
  it('garde un réglage valide', () => { expect(decoder('{"image":"legere","mouvement":"reduit"}')).toEqual({ image: 'legere', mouvement: 'reduit', inclinaison: false, entreeVue: false, guideVu: false, quiz: [] }); });
});
