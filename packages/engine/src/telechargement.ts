// Télécharge un fichier 3D en surveillant son avancée : coupé ou bloqué en route, il reprend là où il en était.
import { avecReprise } from './reprise';

export const SILENCE_MS = 15_000; // plus rien reçu pendant ce temps : il est bloqué. Une connexion lente, elle, avance toujours un peu.
export const PROGRES = 256 * 1024; // octets gagnés entre deux coupures : à ce rythme, le fichier finira par arriver
let dernierOctet = -SILENCE_MS; // commun à tous les fichiers : l'un peut attendre son tour derrière un autre, sur une connexion lente

// Ce qui est déjà arrivé. Les octets sont ceux du fichier, décompressé : l'hébergeur envoie le fichier entier compressé, mais sa suite telle quelle.
interface Recu { readonly morceaux: readonly Uint8Array<ArrayBuffer>[]; readonly octets: number; readonly marque: string; readonly type: string }
const RIEN: Recu = { morceaux: [], octets: 0, marque: '', type: '' };
const ajouter = (recu: Recu, morceau: Uint8Array<ArrayBuffer>): Recu => ({ ...recu, morceaux: [...recu.morceaux, morceau], octets: recu.octets + morceau.length });
const reunir = ({ morceaux, type }: Recu): Blob => new Blob([...morceaux], { type });

const marqueDe = ({ headers }: Response): string => (headers.get('ETag') ?? '').replace(/^W\//, ''); // « W/ » : le même fichier, envoyé compressé
const placeDe = ({ headers }: Response): string => headers.get('Content-Range') ?? '';
const debutDe = (response: Response): Recu => ({ ...RIEN, marque: marqueDe(response), type: response.headers.get('Content-Type') ?? '' });

// La suite n'est recollée que si c'est bien celle du même fichier, et jusqu'à sa fin. « total » : sa taille annoncée.
function lireSuite(response: Response, { octets, marque }: Recu): number | null {
  const [, debut, fin, total] = (/^bytes (\d+)-(\d+)\/(\d+)$/.exec(placeDe(response)) ?? []).map(Number);
  return total !== undefined && debut === octets && fin === total - 1 && marqueDe(response) === marque ? total : null;
}

// Une demande, du premier octet manquant à la fin. « noter » garde ce qui arrive, pour la demande suivante.
async function demander(adresse: string, acquis: Recu, signal: AbortSignal, noter: (recu: Recu) => void): Promise<Blob> {
  const enRoute = acquis.octets > 0;
  // Une suite ne va pas dans le cache du navigateur : elle pourrait y passer pour le fichier entier.
  const response = await fetch(adresse, enRoute ? { signal, cache: 'no-store', headers: { Range: `bytes=${acquis.octets}-` } } : { signal });
  if (enRoute && response.status === 416 && placeDe(response) === `bytes */${acquis.octets}`) return reunir(acquis); // coupé juste après le dernier octet
  const suite = enRoute && (response.status === 206 || response.status === 416);
  if (!suite && !response.ok) throw Object.assign(new Error(`${adresse} : ${response.status}`), { response }); // ce qui est arrivé reste acquis
  const total = suite ? lireSuite(response, acquis) : null;
  if (total === null) noter(RIEN); // tout est renvoyé, ou la suite ne convient pas : on repart de zéro
  if (suite && total === null) {
    await response.body?.cancel();
    throw new Error(`Suite inutilisable : ${adresse}`);
  }
  if (!response.body) return await response.blob();
  let recu = total === null ? debutDe(response) : acquis;
  const lecteur = response.body.getReader();
  for (let lu = await lecteur.read(); !lu.done; lu = await lecteur.read()) {
    dernierOctet = performance.now();
    recu = ajouter(recu, lu.value);
    if (recu.marque) noter(recu); // sans marque, rien ne prouverait que la suite vient du même fichier
  }
  if (total !== null && recu.octets !== total) {
    noter(RIEN);
    throw new Error(`Fichier incomplet : ${adresse}`);
  }
  return reunir(recu);
}

async function surveiller(adresse: string, recevoir: (signal: AbortSignal) => Promise<Blob>): Promise<Blob> {
  const arret = new AbortController();
  let minuteur: ReturnType<typeof setTimeout> | undefined;
  const veiller = (delai: number): void => {
    minuteur = setTimeout(() => {
      const reste = dernierOctet + SILENCE_MS - performance.now();
      if (reste > 0) veiller(reste);
      else arret.abort(new Error(`Téléchargement bloqué : ${adresse}`));
    }, delai);
  };
  try {
    veiller(SILENCE_MS);
    return await recevoir(arret.signal);
  } finally { clearTimeout(minuteur); }
}

export function telecharger(adresse: string): Promise<Blob> {
  let recu = RIEN;
  let gagne = 0; // le plus loin où l'on soit arrivé : repartir de zéro n'est pas avancer
  const avance = (): boolean => {
    if (recu.octets < gagne + PROGRES) return false;
    gagne = recu.octets;
    return true;
  };
  return avecReprise(() => surveiller(adresse, (signal) => demander(adresse, recu, signal, (nouveau) => { recu = nouveau; })), { avance });
}
