// Une connexion coupée en plein téléchargement, face à un serveur qui répond comme l'hébergeur : le fichier entier part compressé, la suite part telle quelle.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, request, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { attendre3D } from './outils';

const SORTIE = path.resolve(process.env.SITE_ESSAIS ?? 'apps/web', 'out');
const TYPES: Readonly<Record<string, string>> = { '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.json': 'application/json' };
interface Demande { readonly plage: string | null; readonly envoyes: number; readonly total: number }

// Coupe la première demande de chaque fichier 3D à la moitié de ce qui voyage.
async function couperLePremier(requete: IncomingMessage, reponse: ServerResponse, chemin: string, demandes: Map<string, readonly Demande[]>): Promise<void> {
  const fichier = await readFile(path.join(SORTIE, chemin));
  const marque = `"${createHash('md5').update(fichier).digest('hex')}"`;
  const plage = requete.headers.range ?? null;
  const debut = Number(/^bytes=(\d+)-$/.exec(plage ?? '')?.[1] ?? 0);
  const deja = demandes.get(chemin) ?? [];
  const type = TYPES[path.extname(chemin)] ?? 'application/octet-stream';
  demandes.set(chemin, [...deja, { plage, envoyes: fichier.length - debut, total: fichier.length }]);
  if (plage) {
    reponse.writeHead(206, { 'Content-Type': type, ETag: marque, 'Content-Range': `bytes ${debut}-${fichier.length - 1}/${fichier.length}`, 'Content-Length': fichier.length - debut }).end(fichier.subarray(debut));
    return;
  }
  const comprime = gzipSync(fichier);
  reponse.writeHead(200, { 'Content-Type': type, ETag: `W/${marque}`, 'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=31536000, immutable' });
  if (deja.length > 0) { reponse.end(comprime); return; }
  reponse.write(comprime.subarray(0, comprime.length / 2), () => { setTimeout(() => { reponse.destroy(); }, 150); }); // le temps que la moitié arrive
}

async function serveurCoupant(site: string, demandes: Map<string, readonly Demande[]>): Promise<Server> {
  const serveur = createServer((requete, reponse) => {
    const { pathname } = new URL(requete.url ?? '/', site);
    if (/^\/3d\/(cerveau|neurone)-v\d+\/[\w-]+\.glb$|^\/3d\/cerveau-v\d+\/tissu-\d+k\.webp$/.test(pathname)) {
      couperLePremier(requete, reponse, pathname, demandes).catch(() => { reponse.destroy(); });
      return;
    }
    const { host: _, ...headers } = requete.headers;
    request(new URL(requete.url ?? '/', site), { headers }, (r) => { reponse.writeHead(r.statusCode ?? 500, r.headers); r.pipe(reponse); }).on('error', () => { reponse.destroy(); }).end();
  });
  await new Promise<void>((pret) => { serveur.listen(0, 'localhost', pret); });
  return serveur;
}

for (const scene of ['cerveau', 'neurone'] as const) {
  test(`coupé en plein milieu, chaque fichier 3D reprend là où il en était (${scene})`, async ({ page, baseURL }) => {
    const demandes = new Map<string, readonly Demande[]>();
    const serveur = await serveurCoupant(baseURL ?? '', demandes);
    try {
      await page.addInitScript(() => { localStorage.setItem('neuromiwa.preferences', '{"entreeVue":true}'); });
      await page.goto(`http://localhost:${(serveur.address() as AddressInfo).port}/fr/${scene}/`);
      await attendre3D(page);
      const siens = [...demandes].filter(([chemin]) => chemin.includes(`/${scene}-`) || chemin.includes('tissu')); // la vue voisine se prépare encore
      expect(siens.length).toBeGreaterThanOrEqual(2);
      for (const [chemin, vues] of siens) {
        expect(vues.map((v) => v.plage !== null), chemin).toEqual([false, true]); // une coupure, une suite
        expect(vues[1]?.envoyes, chemin).toBeLessThan((vues[1]?.total ?? 0) * 0.8); // et non le fichier entier
      }
    } finally {
      serveur.closeAllConnections();
      serveur.close();
    }
  });
}
