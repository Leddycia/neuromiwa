import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PAUSES_MS } from './reprise';

let [telecharger, SILENCE_MS, PROGRES] = [undefined as unknown as typeof import('./telechargement').telecharger, 15_000, 0];
type Reponse = (signal: AbortSignal, demande: RequestInit) => Promise<Response>;
const octets = (texte: string): Uint8Array => new TextEncoder().encode(texte);
const attendre = (ms: number): Promise<void> => new Promise((fini) => { setTimeout(fini, ms); });
const arrete = (signal: AbortSignal): Promise<never> => new Promise((_, refuser) => { signal.addEventListener('abort', () => { refuser(signal.reason as Error); }); });
const muet: Reponse = (signal) => arrete(signal); // ni réponse, ni erreur
// Envoie ses morceaux un par un, puis se termine ou ne dit plus rien.
const envoi = (morceaux: readonly string[], { pause = 0, bloque = false } = {}): Reponse => (signal) => Promise.resolve(new Response(new ReadableStream<Uint8Array>({
  start: async (sortie) => {
    signal.addEventListener('abort', () => { sortie.error(signal.reason); });
    for (const morceau of morceaux) { await attendre(pause); sortie.enqueue(octets(morceau)); }
    if (!bloque) sortie.close();
  },
}), { headers: { 'Content-Type': 'image/webp' } }));

function servir(...reponses: readonly Reponse[]): { demandes: () => number; signaux: AbortSignal[] } {
  const signaux: AbortSignal[] = [];
  vi.stubGlobal('fetch', (_: string, demande: RequestInit & { signal: AbortSignal }) => {
    signaux.push(demande.signal);
    return (reponses[signaux.length - 1] ?? muet)(demande.signal, demande);
  });
  return { demandes: () => signaux.length, signaux };
}

describe('téléchargement surveillé', () => {
  beforeEach(async () => {
    vi.resetModules(); // l'heure du dernier octet reçu est commune à tous les téléchargements
    ({ telecharger, SILENCE_MS, PROGRES } = await import('./telechargement'));
    vi.useFakeTimers(); vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('rend le fichier entier et son type, sans rien laisser derrière', async () => {
    const { demandes } = servir(envoi(['neu', 'rone']));
    const resultat = telecharger('/a.webp');
    await vi.advanceTimersByTimeAsync(1);
    const fichier = await resultat;
    expect([await fichier.text(), fichier.type, demandes(), vi.getTimerCount()]).toEqual(['neurone', 'image/webp', 1, 0]);
  });
  it.each([['sans réponse', muet], ['en route', envoi(['neu'], { bloque: true })]])('bloqué %s, il est arrêté puis redemandé en entier', async (_, bloque) => {
    const { demandes, signaux } = servir(bloque, envoi(['neurone']));
    const resultat = telecharger('/a.glb');
    await vi.advanceTimersByTimeAsync(SILENCE_MS - 1);
    expect([demandes(), signaux[0]?.aborted]).toEqual([1, false]);
    await vi.advanceTimersByTimeAsync(PAUSES_MS[0] + 2);
    expect([await (await resultat).text(), demandes(), signaux[0]?.aborted]).toEqual(['neurone', 2, true]);
  });
  it('une connexion très lente mais vivante n’est jamais interrompue', async () => {
    const { demandes } = servir(envoi(['n', 'e', 'u', 'r', 'o', 'n', 'e'], { pause: SILENCE_MS - 1000 }));
    const resultat = telecharger('/a.glb');
    await vi.advanceTimersByTimeAsync(SILENCE_MS * 7);
    expect([await (await resultat).text(), demandes()]).toEqual(['neurone', 1]);
  });
  it('un fichier qui attend son tour derrière un autre n’est pas cru bloqué', async () => {
    const { demandes } = servir(envoi(['a', 'b', 'c', 'd'], { pause: 10_000 }), (signal) => Promise.race([arrete(signal), attendre(41_000).then(() => new Response('second'))]));
    const resultats = Promise.all([telecharger('/a.webp'), telecharger('/b.webp')]);
    await vi.advanceTimersByTimeAsync(42_000);
    expect([await Promise.all((await resultats).map((f) => f.text())), demandes()]).toEqual([['abcd', 'second'], 2]);
  });
  it('bloqué deux fois, il le dit au lieu d’attendre sans fin', async () => {
    const { demandes } = servir(muet, muet);
    const resultat = expect(telecharger('/a.glb')).rejects.toThrow('bloqué');
    await vi.advanceTimersByTimeAsync(SILENCE_MS * 2 + PAUSES_MS[0]);
    await resultat;
    expect([demandes(), vi.getTimerCount()]).toEqual([2, 0]);
  });
  it('un fichier absent n’est pas redemandé', async () => {
    const { demandes } = servir(() => Promise.resolve(new Response('', { status: 404 })));
    await expect(telecharger('/a.webp')).rejects.toThrow('404');
    expect([demandes(), vi.getTimerCount()]).toEqual([1, 0]);
  });
});

// Un hébergeur qui sait reprendre en route. Chaque demande est coupée après « coupes[n] » octets ; sans coupe, le fichier va au bout.
interface Hebergeur { readonly coupes?: readonly number[]; readonly marques?: readonly string[]; readonly bloque?: boolean; readonly change?: (n: number, normale: Response) => Response }
function heberger(fichier: Uint8Array<ArrayBuffer>, { coupes = [], marques = [], bloque = false, change = (_, r) => r }: Hebergeur = {}): { plages: () => (string | null)[]; caches: () => (string | undefined)[]; envoyes: () => number } {
  const plages: (string | null)[] = [];
  const caches: (string | undefined)[] = [];
  let envoyes = 0;
  vi.stubGlobal('fetch', (_: string, { signal, headers, cache }: RequestInit & { signal: AbortSignal }) => {
    const n = plages.length;
    const plage = new Headers(headers).get('Range');
    plages.push(plage);
    caches.push(cache);
    const debut = plage ? Number(/^bytes=(\d+)-$/.exec(plage)?.[1]) : 0;
    const total = fichier.length;
    const marque = marques[n] ?? '"abc"';
    if (debut >= total) return Promise.resolve(change(n, new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } })));
    const reste = fichier.subarray(debut);
    const partie = reste.slice(0, coupes[n] ?? reste.length);
    const corps = new ReadableStream<Uint8Array<ArrayBuffer>>({
      start: async (sortie) => {
        signal.addEventListener('abort', () => { sortie.error(signal.reason); });
        for (let i = 0; i < partie.length; i += 65_536) { sortie.enqueue(partie.slice(i, i + 65_536)); await attendre(0); }
        envoyes += partie.length;
        if (coupes[n] === undefined) sortie.close();
        else if (!bloque) sortie.error(new TypeError('network error'));
      },
    });
    // Entier, le fichier voyage compressé : sa marque est « faible » et sa taille n'est pas dite. La suite, elle, est envoyée telle quelle.
    const entetes: Record<string, string> = { 'Content-Type': 'model/gltf-binary', ...(marque ? { ETag: plage ? marque : `W/${marque}` } : {}), ...(plage ? { 'Content-Range': `bytes ${debut}-${total - 1}/${total}` } : {}) };
    return Promise.resolve(change(n, new Response(corps, { status: plage ? 206 : 200, headers: entetes })));
  });
  return { plages: () => plages, caches: () => caches, envoyes: () => envoyes };
}
const melange = (taille: number): Uint8Array<ArrayBuffer> => Uint8Array.from({ length: taille }, (_, i) => (i * 31 + (i >> 8) * 7) % 251); // un octet perdu ou répété se verrait
const identique = async (fichier: Blob, attendu: Uint8Array): Promise<boolean> => Buffer.from(await fichier.arrayBuffer()).equals(Buffer.from(attendu));

describe('reprise en route', () => {
  beforeEach(async () => {
    vi.resetModules();
    ({ telecharger, SILENCE_MS, PROGRES } = await import('./telechargement'));
    vi.useFakeTimers(); vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  const finir = async <T>(resultat: Promise<T>, ms = 60_000): Promise<T> => { resultat.catch(() => undefined); await vi.advanceTimersByTimeAsync(ms); return resultat; };

  it('coupé en route, le fichier reprend là où il en était, sans rien perdre ni répéter', async () => {
    const modele = melange(1_000_000);
    const { plages, caches, envoyes } = heberger(modele, { coupes: [300_001, 199_999] });
    const fichier = await finir(telecharger('/a.glb'));
    expect(await identique(fichier, modele)).toBe(true);
    expect([fichier.type, plages(), envoyes()]).toEqual(['model/gltf-binary', [null, 'bytes=300001-', 'bytes=500000-'], modele.length]);
    expect(caches()).toEqual([undefined, 'no-store', 'no-store']); // un morceau ne doit pas passer pour le fichier dans le cache du navigateur
    expect(vi.getTimerCount()).toBe(0);
  });
  it('tant qu’il avance, il n’est pas abandonné : cinq coupures passent', async () => {
    const modele = melange(6 * PROGRES);
    const { plages, envoyes } = heberger(modele, { coupes: Array.from({ length: 5 }, () => PROGRES) });
    expect(await identique(await finir(telecharger('/a.glb')), modele)).toBe(true);
    expect([plages().length, envoyes()]).toEqual([6, modele.length]);
  });
  it('coupé sans presque avancer, il est abandonné après trois demandes', async () => {
    const { plages } = heberger(melange(1_000_000), { coupes: Array.from({ length: 9 }, () => 1000) });
    await expect(finir(telecharger('/a.glb'))).rejects.toThrow('network error');
    expect(plages()).toEqual([null, 'bytes=1000-', 'bytes=2000-']);
  });
  it('bloqué en route, il est arrêté puis reprend lui aussi', async () => {
    const modele = melange(500_000);
    const { plages } = heberger(modele, { coupes: [200_000], bloque: true });
    expect(await identique(await finir(telecharger('/a.glb'), SILENCE_MS + 2000), modele)).toBe(true);
    expect(plages()).toEqual([null, 'bytes=200000-']);
  });
  it('coupé juste après le dernier octet, il est complet', async () => {
    const modele = melange(300_000);
    const { plages } = heberger(modele, { coupes: [300_000] });
    expect(await identique(await finir(telecharger('/a.glb')), modele)).toBe(true);
    expect(plages()).toEqual([null, 'bytes=300000-']);
  });
  it('le fichier a changé entre-temps : on repart de zéro, jamais de mélange', async () => {
    const modele = melange(400_000);
    const { plages } = heberger(modele, { coupes: [200_000], marques: ['"ancien"', '"neuf"', '"neuf"'] });
    expect(await identique(await finir(telecharger('/a.glb')), modele)).toBe(true);
    expect(plages()).toEqual([null, 'bytes=200000-', null]);
  });
  it('sans marque pour le reconnaître, il est redemandé en entier', async () => {
    const modele = melange(400_000);
    const { plages } = heberger(modele, { coupes: [300_000], marques: ['', ''] });
    expect(await identique(await finir(telecharger('/a.glb')), modele)).toBe(true);
    expect(plages()).toEqual([null, null]);
  });
  it('un hébergeur qui renvoie tout au lieu de la suite est compris', async () => {
    const modele = melange(400_000);
    const { plages } = heberger(modele, { coupes: [200_000], change: (n, r) => (n === 1 ? new Response(modele, { headers: { ETag: '"abc"', 'Content-Type': 'model/gltf-binary' } }) : r) });
    expect(await identique(await finir(telecharger('/a.glb')), modele)).toBe(true);
    expect(plages()).toEqual([null, 'bytes=200000-']);
  });
  it.each([
    ['une autre suite que celle demandée', new Response('x', { status: 206, headers: { ETag: '"abc"', 'Content-Range': 'bytes 5-9/400000' } })],
    ['une suite sans place', new Response('x', { status: 206, headers: { ETag: '"abc"' } })],
    ['une suite trop courte', new Response('x', { status: 206, headers: { ETag: '"abc"', 'Content-Range': 'bytes 200000-399999/400000' } })],
    ['un refus de la suite', new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */77' } })],
  ])('%s : on repart de zéro', async (_, fausse) => {
    const modele = melange(400_000);
    const { plages } = heberger(modele, { coupes: [200_000], change: (n, r) => (n === 1 ? fausse : r) });
    expect(await identique(await finir(telecharger('/a.glb')), modele)).toBe(true);
    expect(plages()).toEqual([null, 'bytes=200000-', null]);
  });
  it('un hébergeur débordé pendant la reprise ne fait rien perdre', async () => {
    const modele = melange(400_000);
    const { plages } = heberger(modele, { coupes: [200_000], change: (n, r) => (n === 1 ? new Response('', { status: 503 }) : r) });
    expect(await identique(await finir(telecharger('/a.glb')), modele)).toBe(true);
    expect(plages()).toEqual([null, 'bytes=200000-', 'bytes=200000-']);
  });
  it('une suite refusée n’est pas téléchargée pour rien', async () => {
    const annuler = vi.fn();
    heberger(melange(400_000), { coupes: [200_000], change: (n, r) => (n === 1 ? new Response(new ReadableStream({ cancel: annuler }), { status: 206, headers: { ETag: '"autre"', 'Content-Range': 'bytes 200000-399999/400000' } }) : r) });
    await finir(telecharger('/a.glb'));
    expect(annuler).toHaveBeenCalledOnce();
  });
  it('un hébergeur qui renvoie toujours tout, et coupe toujours, ne fait pas attendre sans fin', async () => {
    const modele = melange(4 * PROGRES);
    let demandes = 0;
    heberger(modele, { coupes: Array.from({ length: 30 }, () => 2 * PROGRES), change: (_, r) => { demandes += 1; return new Response(r.body, { headers: { ETag: '"abc"' } }); } });
    await expect(finir(telecharger('/a.glb'))).rejects.toThrow('network error');
    expect(demandes).toBeLessThanOrEqual(4);
  });
  it('disparu pendant la coupure, il n’est pas redemandé', async () => {
    const { plages } = heberger(melange(400_000), { coupes: [200_000], change: (n, r) => (n === 1 ? new Response('', { status: 404 }) : r) });
    await expect(finir(telecharger('/a.glb'))).rejects.toThrow('404');
    expect(plages().length).toBe(2);
  });
});
