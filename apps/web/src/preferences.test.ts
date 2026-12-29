import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const charger = async (): Promise<typeof import('./preferences')> => { vi.resetModules(); return import('./preferences'); };

describe('réglages gardés dans le navigateur', () => {
  const contenu = new Map<string, string>();
  beforeEach(() => {
    contenu.clear();
    vi.stubGlobal('localStorage', { getItem: (c: string) => contenu.get(c) ?? null, setItem: (c: string, v: string) => { contenu.set(c, v); }, removeItem: (c: string) => { contenu.delete(c); } });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('retrouve à la visite suivante le choix du visiteur, sans toucher au reste', async () => {
    const premiere = await charger();
    expect(premiere.lire()).toEqual({ image: 'auto', mouvement: 'appareil', inclinaison: false, entreeVue: false, guideVu: false, quiz: [] });
    premiere.changer({ mouvement: 'reduit' });
    premiere.changer({ image: 'texte' });
    expect((await charger()).lire()).toEqual({ image: 'texte', mouvement: 'reduit', inclinaison: false, entreeVue: false, guideVu: false, quiz: [] });
  });
  it('se souvient que l’entrée a été vue', async () => {
    (await charger()).changer({ entreeVue: true });
    expect((await charger()).lire().entreeVue).toBe(true);
    contenu.set('neuromiwa.preferences', '{"entreeVue":"oui"}'); // valeur abîmée : on la rejoue
    expect((await charger()).lire().entreeVue).toBe(false);
  });
  it('ne propose le guide qu’aux nouveaux venus', async () => {
    contenu.set('neuromiwa.preferences', '{"entreeVue":true}'); // une visite d'avant le guide
    expect((await charger()).lire().guideVu).toBe(true);
    contenu.clear();
    (await charger()).changer({ entreeVue: true }); // l'entrée vient d'être vue pour la première fois
    expect((await charger()).lire().guideVu).toBe(false);
    (await charger()).changer({ guideVu: true });
    expect((await charger()).lire().guideVu).toBe(true);
  });
  it('garde les bonnes réponses du quiz, sans doublon ni valeur abîmée', async () => {
    (await charger()).changer({ quiz: ['seuil', 'fente'] });
    expect((await charger()).lire().quiz).toEqual(['seuil', 'fente']);
    contenu.set('neuromiwa.preferences', '{"quiz":["seuil","seuil",3,null,"<b>","fente"]}');
    expect((await charger()).lire().quiz).toEqual(['seuil', 'fente']);
    contenu.set('neuromiwa.preferences', '{"quiz":"seuil"}');
    expect((await charger()).lire().quiz).toEqual([]);
  });
  it('efface tout ce que le site garde, et rien d’autre', async () => {
    const { changer, effacer, lire } = await charger();
    changer({ image: 'texte', entreeVue: true, guideVu: true, quiz: ['seuil'] });
    contenu.set('neuromiwa.langue', 'ht');
    contenu.set('ailleurs', 'intact');
    expect(effacer()).toBe(true);
    expect([...contenu.keys()]).toEqual(['ailleurs']);
    expect(lire()).toEqual({ image: 'auto', mouvement: 'appareil', inclinaison: false, entreeVue: false, guideVu: false, quiz: [] });
  });
  it('relit ce qui est gardé quand un autre onglet l’a effacé', async () => {
    const { changer, lire, relire } = await charger();
    changer({ image: 'texte', guideVu: true });
    contenu.clear(); // effacé ailleurs
    expect(lire().image).toBe('texte');
    relire();
    expect(lire()).toEqual({ image: 'auto', mouvement: 'appareil', inclinaison: false, entreeVue: false, guideVu: false, quiz: [] });
  });
  it('dit quand le navigateur refuse d’effacer', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, removeItem: () => { throw new Error('interdit'); } });
    expect((await charger()).effacer()).toBe(false);
  });
  it('marche encore quand le navigateur interdit le stockage', async () => {
    const refuser = (): never => { throw new Error('interdit'); };
    vi.stubGlobal('localStorage', { getItem: refuser, setItem: refuser });
    const { changer, lire } = await charger();
    changer({ image: 'legere' });
    expect(lire()).toEqual({ image: 'legere', mouvement: 'appareil', inclinaison: false, entreeVue: false, guideVu: false, quiz: [] });
  });
});
