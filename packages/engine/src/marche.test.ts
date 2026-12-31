import { Vector3 } from 'three/webgpu';
import { describe, expect, it, vi } from 'vitest';
import { creerMarche, placeDevant, type Interieur } from './marche';
import { ecouterMarche, type Commandes } from './ecouterMarche';

// Un intérieur tout simple : une boule de 60 mm de rayon, où l'on reste à 9 mm du bord.
const boule: Interieur = { distance: (p) => p.length() - 0.06, marge: 0.009, pas: 0.005 };
const PAS = 1 / 60;
const poser = (x = 0, y = 0, z = 0): { place: Vector3; cible: Vector3 } => ({ place: new Vector3(x, y, z), cible: new Vector3(x, y, z - 0.04) }); // regarde vers -Z
const jouer = (marche: ReturnType<typeof creerMarche>, { place, cible }: { place: Vector3; cible: Vector3 }, images: number, chaque: () => void = () => undefined): void => {
  for (let i = 0; i < images; i += 1) { chaque(); marche.avancer(PAS, place, cible, boule); }
};

describe('se déplacer à l’intérieur', () => {
  it('avance dans le sens du regard, et le point visé suit', () => {
    const [marche, vue] = [creerMarche(), poser()];
    marche.pousser(0, 0, 0.02);
    jouer(marche, vue, 90);
    expect(vue.place.z).toBeCloseTo(-0.02, 3);
    expect(vue.place.distanceTo(vue.cible)).toBeCloseTo(0.04, 9);
  });
  it('regarde autour de soi sans changer de place, et jamais la tête en bas', () => {
    const [marche, vue] = [creerMarche(), poser()];
    marche.regarder(Math.PI / 2, 0);
    jouer(marche, vue, 90);
    expect(vue.place.length()).toBe(0);
    expect(Math.abs(vue.cible.x)).toBeCloseTo(0.04, 3);
    marche.regarder(0, 20);
    jouer(marche, vue, 120);
    expect(Math.abs(vue.cible.y)).toBeLessThan(0.04);
    expect(Math.hypot(vue.cible.x, vue.cible.z)).toBeGreaterThan(0.002);
  });
  it('glisse de côté et vers le haut sans tourner', () => {
    const [marche, vue] = [creerMarche(), poser()];
    marche.pousser(0.01, 0.02, 0);
    jouer(marche, vue, 90);
    expect(vue.place.x).toBeCloseTo(0.01, 3);
    expect(vue.place.y).toBeCloseTo(0.02, 3);
    expect(vue.cible.clone().sub(vue.place).normalize().z).toBeCloseTo(-1, 6);
  });
  it('la paroi arrête le visiteur, sans le laisser sortir, même s’il insiste', () => {
    const [marche, vue] = [creerMarche(), poser(0.01, 0, 0)];
    jouer(marche, vue, 600, () => { marche.pousser(0, 0, 0.01); });
    expect(boule.distance(vue.place)).toBeLessThanOrEqual(-0.009 + 1e-9);
    expect(boule.distance(vue.place)).toBeGreaterThan(-0.011);
    expect(marche.bloquee()).toBe(true);
    marche.regarder(1, 0); // il se tourne : il n'insiste plus
    expect(marche.bloquee()).toBe(false);
  });
  it('touche tenue contre la paroi, il demande à aller plus loin ; de côté ou en tournant, il ne demande rien', () => {
    const [marche, vue] = [creerMarche(), poser(0, 0, -0.045)];
    marche.tenir({ devant: 1, cote: 0, haut: 0, tour: 0 });
    jouer(marche, vue, 60);
    expect(marche.insiste()).toBe(false);
    jouer(marche, vue, 90);
    expect([marche.bloquee(), marche.insiste()]).toEqual([true, true]);
    marche.tenir({ devant: 0, cote: 0, haut: 0, tour: 1 });
    marche.avancer(PAS, vue.place, vue.cible, boule);
    expect([marche.bloquee(), marche.insiste()]).toEqual([false, false]);
    const [autre, ailleurs] = [creerMarche(), poser(0, 0, -0.05)];
    jouer(autre, ailleurs, 90, () => { autre.pousser(0, 0, 0.005); });
    expect([autre.bloquee(), autre.insiste()], 'à la molette, le seuil habituel décide').toEqual([true, false]);
    autre.arreter();
    autre.pousser(-0.005, 0, 0);
    autre.avancer(PAS, ailleurs.place, ailleurs.cible, boule);
    expect(autre.bloquee()).toBe(false);
  });
  it.each([0, 0.2, 0.5, 0.95, 2])('après avoir buté, aller de côté fait oublier la poussée, même si son élan n’est pas fini (%s s d’attente)', (attente) => {
    const [marche, vue] = [creerMarche(), poser(0, 0, -0.045)];
    jouer(marche, vue, 90, () => { marche.pousser(0, 0, 0.002); });
    expect(marche.bloquee()).toBe(true);
    jouer(marche, vue, Math.round(attente / PAS));
    jouer(marche, vue, 12, () => { marche.pousser(0.0064 / 12, 0, 0); });
    expect(marche.bloquee(), 'dès la fin du geste').toBe(false);
    jouer(marche, vue, 120);
    expect(marche.bloquee(), 'une fois posé').toBe(false);
  });
  it('contre la paroi, il glisse le long au lieu de rester collé', () => {
    const [marche, vue] = [creerMarche(), poser(0.05, 0, 0)];
    jouer(marche, vue, 60, () => { marche.pousser(0.002, 0, 0.004); });
    expect(vue.place.z).toBeLessThan(-0.015);
    expect(boule.distance(vue.place)).toBeLessThanOrEqual(-0.009 + 1e-9);
  });
  it('en reculant, on sort : la paroi ne retient pas', () => {
    const [marche, vue] = [creerMarche(), poser()];
    jouer(marche, vue, 240, () => { marche.pousser(0, 0, -0.01); });
    expect(boule.distance(vue.place)).toBeGreaterThan(0);
    expect(marche.bloquee()).toBe(false);
  });
  it('ne file pas : la vitesse et l’élan restent bornés', () => {
    const [marche, vue] = [creerMarche(), poser(0, 0, 0.05)];
    marche.pousser(0, 0, 10);
    marche.avancer(PAS, vue.place, vue.cible, boule);
    expect(0.05 - vue.place.z).toBeLessThan(0.002);
    marche.arreter();
    const avant = vue.place.z;
    jouer(marche, vue, 30);
    expect(vue.place.z).toBe(avant);
  });
  it('une touche tenue avance sans arrêt, puis s’arrête quand on la lâche', () => {
    const [marche, vue] = [creerMarche(), poser(0, 0, 0.04)];
    marche.tenir({ devant: 1, cote: 0, haut: 0, tour: 0 });
    jouer(marche, vue, 60);
    expect(vue.place.z).toBeLessThan(0.025);
    marche.tenir({ devant: 0, cote: 0, haut: 0, tour: 1 });
    jouer(marche, vue, 60);
    const place = vue.place.clone();
    jouer(marche, vue, 30);
    expect(vue.place.distanceTo(place)).toBeLessThan(1e-4);
    expect(Math.abs(vue.cible.x - vue.place.x)).toBeGreaterThan(0.01);
  });
  it('dit jusqu’où l’on peut plonger devant soi sans percer la paroi', () => {
    const devant = new Vector3(0, 0, -1);
    expect(placeDevant(new Vector3(0, 0, 0), devant, 0.04, boule)).toBeCloseTo(0.04, 6);
    const pres = placeDevant(new Vector3(0, 0, -0.05), devant, 0.04, boule);
    expect(pres).toBeGreaterThan(0);
    expect(pres).toBeLessThan(0.009);
  });
});

function gestes(libre = true): { commandes: { [K in keyof Commandes]: ReturnType<typeof vi.fn> }; toile: EventTarget; clavier: EventTarget; jouer: (type: string, options: object, ou?: EventTarget) => Event; ecoute: ReturnType<typeof ecouterMarche>; regler: (oui: boolean) => void } {
  let ouvert = libre;
  const commandes = { regarder: vi.fn(), pousser: vi.fn(), tenir: vi.fn(), surGeste: vi.fn() };
  const [toile, clavier] = [new EventTarget(), new EventTarget()];
  const ecoute = ecouterMarche(toile as HTMLCanvasElement, clavier as Window, () => (ouvert ? { pas: 0.005, parPixel: 0.001 } : null), commandes);
  const jouer = (type: string, options: object, ou: EventTarget = toile): Event => {
    const evenement = Object.assign(new Event(type, { cancelable: true }), { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 0, clientY: 0, deltaY: 0, deltaMode: 0, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...options });
    ou.dispatchEvent(evenement);
    return evenement;
  };
  return { commandes, toile, clavier, jouer, ecoute, regler: (oui) => { ouvert = oui; } };
}

describe('gestes à l’intérieur', () => {
  it('la souris tourne le regard ; bouton droit ou Maj, elle fait glisser de côté', () => {
    const { commandes, jouer } = gestes();
    jouer('pointerdown', {}); jouer('pointermove', { clientX: 50, clientY: 10 }); jouer('pointerup', {});
    expect(commandes.regarder).toHaveBeenCalledTimes(1);
    expect(commandes.regarder.mock.calls[0]?.[0]).toBeGreaterThan(0);
    expect(commandes.pousser).not.toHaveBeenCalled();
    jouer('pointermove', { clientX: 90 }); // plus rien n'est tenu
    jouer('pointerdown', { button: 2 }); jouer('pointermove', { clientX: 50 }); jouer('pointerup', {});
    jouer('pointerdown', { shiftKey: true }); jouer('pointermove', { clientX: 50 }); jouer('pointerup', {});
    expect(commandes.regarder).toHaveBeenCalledTimes(1);
    expect(commandes.pousser).toHaveBeenCalledTimes(2);
    expect(commandes.pousser.mock.calls[0]?.[0]).toBeLessThan(0); // l'image suit la main
  });
  it('la molette avance et recule, sans faire défiler la page', () => {
    const { commandes, jouer } = gestes();
    expect(jouer('wheel', { deltaY: -120 }).defaultPrevented).toBe(true);
    expect(commandes.pousser).toHaveBeenLastCalledWith(0, 0, expect.closeTo(0.005, 9));
    jouer('wheel', { deltaY: 3, deltaMode: 1 }); // Firefox compte en lignes
    expect(commandes.pousser.mock.lastCall?.[2]).toBeLessThan(-0.003);
  });
  it('deux doigts qui s’écartent font avancer, deux doigts qui glissent déplacent de côté', () => {
    const { commandes, jouer, ecoute } = gestes();
    const doigt = (pointerId: number, clientX: number): object => ({ pointerId, clientX, pointerType: 'touch' });
    jouer('pointerdown', doigt(1, 100)); jouer('pointerdown', doigt(2, 200));
    expect(ecoute.enGeste()).toBe(true);
    jouer('pointermove', doigt(2, 300));
    expect(commandes.pousser.mock.lastCall?.[2]).toBeGreaterThan(0.01);
    expect(commandes.regarder).not.toHaveBeenCalled();
    jouer('pointerup', doigt(1, 100)); jouer('pointercancel', doigt(2, 300));
    expect(ecoute.enGeste()).toBe(false);
  });
  it('les flèches avancent et tournent, avec Maj elles déplacent de côté', () => {
    const { commandes, jouer, clavier } = gestes();
    expect(jouer('keydown', { key: 'ArrowUp' }, clavier).defaultPrevented).toBe(true);
    expect(commandes.tenir).toHaveBeenLastCalledWith({ devant: 1, cote: 0, haut: 0, tour: 0 });
    jouer('keydown', { key: 'ArrowRight' }, clavier);
    expect(commandes.tenir).toHaveBeenLastCalledWith({ devant: 1, cote: 0, haut: 0, tour: 1 });
    jouer('keyup', { key: 'ArrowUp' }, clavier); jouer('keyup', { key: 'ArrowRight' }, clavier);
    jouer('keydown', { key: 'ArrowLeft', shiftKey: true }, clavier); jouer('keydown', { key: 'ArrowUp', shiftKey: true }, clavier);
    expect(commandes.tenir).toHaveBeenLastCalledWith({ devant: 0, cote: -1, haut: 1, tour: 0 });
    jouer('blur', {}, clavier);
    expect(commandes.tenir).toHaveBeenLastCalledWith({ devant: 0, cote: 0, haut: 0, tour: 0 });
  });
  it('laisse les flèches aux réglages, aux raccourcis et aux autres touches', () => {
    const { commandes, clavier } = gestes();
    const reglage = { closest: () => ({}) };
    for (const options of [{ key: 'ArrowUp', cible: reglage }, { key: 'ArrowUp', ctrlKey: true }, { key: 'a' }]) {
      const evenement = Object.assign(new Event('keydown', { cancelable: true }), { shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...options });
      if ('cible' in options) Object.defineProperty(evenement, 'target', { value: options.cible });
      clavier.dispatchEvent(evenement);
      expect(evenement.defaultPrevented).toBe(false);
    }
    expect(commandes.tenir).not.toHaveBeenCalled();
  });
  it('dehors, ne prend aucun geste ; un geste commencé dehors reste à la rotation jusqu’au bout', () => {
    const { commandes, jouer, clavier, regler, ecoute } = gestes(false);
    expect(jouer('wheel', { deltaY: -120 }).defaultPrevented).toBe(false);
    jouer('keydown', { key: 'ArrowUp' }, clavier);
    jouer('pointerdown', {});
    regler(true);
    jouer('pointermove', { clientX: 50 });
    expect(ecoute.enGeste()).toBe(false);
    expect([commandes.regarder, commandes.pousser, commandes.tenir].every((f) => f.mock.calls.length === 0)).toBe(true);
  });
  it('n’écoute plus après l’arrêt', () => {
    const { commandes, jouer, ecoute, clavier } = gestes();
    ecoute.oublier();
    jouer('wheel', { deltaY: -120 }); jouer('pointerdown', {}); jouer('pointermove', { clientX: 9 }); jouer('keydown', { key: 'ArrowUp' }, clavier);
    expect([commandes.regarder, commandes.pousser, commandes.tenir].every((f) => f.mock.calls.length === 0)).toBe(true);
  });
});
