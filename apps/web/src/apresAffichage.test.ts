import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apresAffichage } from './apresAffichage';

describe('agir une fois l’image affichée', () => {
  let attente: Map<number, FrameRequestCallback>;
  const image = (): void => { const prevues = [...attente.values()]; attente = new Map(); prevues.forEach((f) => { f(0); }); };
  beforeEach(() => {
    attente = new Map();
    let numero = 0;
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { numero += 1; attente.set(numero, f); return numero; });
    vi.stubGlobal('cancelAnimationFrame', (n: number) => { attente.delete(n); });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('laisse passer l’image du changement, puis agit une seule fois', () => {
    const agir = vi.fn();
    apresAffichage(agir);
    expect(agir).not.toHaveBeenCalled();
    image();
    expect(agir, 'la page vient de changer : pas encore').not.toHaveBeenCalled();
    image();
    image();
    expect(agir).toHaveBeenCalledTimes(1);
  });
  it.each([0, 1])('n’agit plus si on y renonce après %i image', (images) => {
    const agir = vi.fn();
    const renoncer = apresAffichage(agir);
    if (images === 1) image();
    renoncer();
    image();
    image();
    expect(agir).not.toHaveBeenCalled();
  });
});
