import { describe, expect, it } from 'vitest';
import { LANGUES } from '@neuromiwa/content/langues';
import { FORCES } from '@neuromiwa/scenes/eeg';
import { compterJustes, CORRECTIONS, entrainer, etapeA, EXEMPLES, JEUX, NOUVELLES } from '@neuromiwa/scenes/mangues';
import reference from '../../../calculs/neurone/reference.json';
import { nombre } from './nombre';
import { nomsDesBoutons } from './Contenu';
import { ECHELLES, filInformation, filVisite, PAGES_EN_PIED, PAGES_INFORMATION, remplir } from './navigation';
import { TEXTES } from './textes';
import { NAVIGATION } from './textes/navigation';
import { PAGES, type Ligne, type Section } from './textes/pages';

const sections = (langue: typeof LANGUES[number]): readonly Section[] => PAGES_INFORMATION.flatMap((p) => (p === 'plan' ? [] : [...PAGES[langue][p].sections, ...(p === 'neurone-reglable' || p === 'entrainer-ia' || p === 'eeg' ? PAGES[langue][p].suite : [])]));
const lignes = (s: Section): readonly Ligne[] => [...(s.lignes ?? []), ...(s.liste ?? [])];
const morceaux = (langue: typeof LANGUES[number]): readonly (string | { readonly texte: string; readonly lien: string })[] => sections(langue).flatMap(lignes).flat();
const textes = (langue: typeof LANGUES[number]): readonly string[] => [
  ...sections(langue).flatMap((s) => (s.titre ? [s.titre] : [])),
  ...morceaux(langue).map((m) => (typeof m === 'string' ? m : m.texte)),
  ...PAGES_INFORMATION.map((p) => PAGES[langue][p].description),
  PAGES[langue].projet.sources.titre, PAGES[langue].projet.sources.phrase, ...Object.values(PAGES[langue].projet.sources.themes),
  ...Object.values(NAVIGATION[langue].guide.etapes).flatMap((e) => [e.doigt, e.souris]),
];

describe('chemin depuis l’accueil', () => {
  const nav = NAVIGATION.fr;
  it('dans une vue entière, aucun chemin', () => {
    expect(filVisite('fr', { id: 'neurone', nom: 'Neurone' }, undefined)).toBeUndefined(); // la barre des vues le dit déjà
  });
  it('une partie choisie s’ajoute, et son échelle devient un lien', () => {
    expect(filVisite('ht', { id: 'neurone', nom: 'Newòn' }, 'Aksòn')).toEqual([{ nom: 'Newòn', adresse: '/ht/neurone/' }, { nom: 'Aksòn' }]);
  });
  it('chaque page d’information part de l’accueil', () => {
    for (const p of PAGES_INFORMATION) expect(filInformation('en', NAVIGATION.en, p)).toEqual([{ nom: 'Home', adresse: '/en/' }, { nom: NAVIGATION.en.pages[p] }]);
  });
});

describe('remplir un texte', () => {
  it('met la valeur à sa place, et refuse un nom inconnu', () => {
    expect(remplir('Étape {n} sur {total}', { n: 2, total: 5 })).toBe('Étape 2 sur 5');
    expect(() => remplir('{absent}', {})).toThrow('absent');
  });
});

describe('textes des pages', () => {
  it('les pages du menu ne sont pas répétées en pied de page', () => { expect(PAGES_EN_PIED).toEqual(['projet', 'plan', 'mentions-legales', 'confidentialite', 'cookies', 'accessibilite']); });
  it.each(LANGUES)('%s : chaque bouton cité existe et porte un nom', (langue) => {
    const noms = nomsDesBoutons(TEXTES[langue], NAVIGATION[langue]);
    expect(Object.values(noms).filter((nom) => nom === '')).toEqual([]);
    for (const t of textes(langue)) expect(remplir(t, noms)).not.toMatch(/[{}]/);
  });
  it.each(LANGUES)('%s : chaque échelle est nommée', (langue) => {
    for (const e of ECHELLES) expect([NAVIGATION[langue].echelles[e], NAVIGATION[langue].niveaux[e]].every(Boolean)).toBe(true);
  });
  it.each(LANGUES)('%s : chaque lien a une adresse sûre', (langue) => {
    for (const m of morceaux(langue)) if (typeof m !== 'string') expect(m.lien).toMatch(/^https:/);
  });
  it('les trois langues ont les mêmes sections et les mêmes liens, dans le même ordre', () => {
    const forme = (langue: typeof LANGUES[number]): unknown => sections(langue).map((s) => [Boolean(s.titre), lignes(s).map((l) => (typeof l === 'string' ? 0 : l.filter((m) => typeof m !== 'string').length))]);
    expect(forme('ht')).toEqual(forme('fr'));
    expect(forme('en')).toEqual(forme('fr'));
  });
  it.each(LANGUES)('%s : la page de l’EEG annonce les forces calculées pour les ondes alpha', (langue) => {
    const texte = JSON.stringify(PAGES[langue].eeg.suite[0]);
    for (const force of [FORCES.fermes.alpha, FORCES.ouverts.alpha]) expect(texte).toContain(`(${nombre(langue, force, 1)}\u00a0µV)`);
    expect(texte).toContain(` ${Math.round(FORCES.fermes.alpha / FORCES.ouverts.alpha)} `);
    for (const lente of ['delta', 'theta'] as const) expect(FORCES.ouverts[lente]).toBeGreaterThan(FORCES.fermes[lente]);
  });
  it.each(LANGUES)('%s : la page de l’entraînement annonce les réponses justes vraiment obtenues', (langue) => {
    const essais = PAGES[langue]['entrainer-ia'].suite[0]?.liste ?? [];
    expect(essais).toHaveLength(JEUX.length);
    JEUX.forEach((jeu, i) => { expect(essais[i]).toContain(` ${compterJustes(etapeA(entrainer(EXEMPLES[jeu]), CORRECTIONS).neurone, NOUVELLES)} `); });
  });
  it.each(LANGUES)('%s : la page du neurone annonce le vrai nombre de réglages comparés au calcul en Python', (langue) => {
    expect(JSON.stringify(PAGES[langue]['neurone-reglable'].suite.at(-1))).toContain(` ${reference.length} `);
  });
  it('le français garde ses espaces insécables et ses apostrophes courbes', () => {
    for (const t of textes('fr')) { expect(t).not.toMatch(/ [:;?!»]|« /); expect(t).not.toContain('\''); }
  });
  it.each(LANGUES)('%s : aucune description ne dépasse ce qu’un moteur de recherche affiche', (langue) => {
    for (const p of PAGES_INFORMATION) expect(PAGES[langue][p].description.length).toBeLessThanOrEqual(160);
  });
});
