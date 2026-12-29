// Lit la forme des six couches du cortex et de la substance blanche dans H01 (Draco, rangé en fragments), et la rend en triangles simples.
// Depuis la racine : node pipeline/cortex/couches.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { compileFunction } from 'node:vm';
import { gunzipSync } from 'node:zlib';

const RACINE = path.resolve(import.meta.dirname, '../..');
const DOSSIER = path.join(RACINE, 'assets-raw/h01-cortex');
const FINESSE = 1; // 0 : tous les points ; 1 : un sur deux
const PAS_MAX = 65_535; // chaque fragment est noté sur 16 bits

// Le décodeur livré avec three est écrit pour un navigateur : on le lit sans l'installer.
async function ouvrirDraco() {
  const adresse = createRequire(path.join(RACINE, 'packages/scenes/package.json')).resolve('three/addons/libs/draco/draco_decoder.js');
  const module = { exports: {} };
  compileFunction(readFileSync(adresse, 'utf8'), ['module', 'exports', 'require', '__filename', '__dirname'])(module, module.exports, createRequire(import.meta.url), adresse, path.dirname(adresse));
  return module.exports();
}

// L'index d'un fichier « sharded » : où commence et finit chaque objet.
export function lireIndex(octets, bits) {
  const base = 16 * 2 ** bits;
  const objets = new Map();
  for (let m = 0; m < 2 ** bits; m += 1) {
    const [de, a] = [Number(octets.readBigUInt64LE(16 * m)), Number(octets.readBigUInt64LE(16 * m + 8))];
    if (de === a) continue;
    const table = gunzipSync(octets.subarray(base + de, base + a));
    const nombre = table.length / 24;
    let [id, fin] = [0n, 0];
    for (let i = 0; i < nombre; i += 1) {
      id += table.readBigUInt64LE(8 * i);
      const debut = fin + Number(table.readBigUInt64LE(8 * (nombre + i)));
      fin = debut + Number(table.readBigUInt64LE(8 * (2 * nombre + i)));
      objets.set(Number(id), [base + debut, base + fin]);
    }
  }
  return objets;
}

// La notice d'un objet, puis la place de ses morceaux : ils sont rangés juste avant elle.
export function lireNotice(notice, finDesMorceaux) {
  let ici = 0;
  const reels = (n) => Array.from({ length: n }, () => { ici += 4; return notice.readFloatLE(ici - 4); });
  const entiers = (n) => Array.from({ length: n }, () => { ici += 4; return notice.readUInt32LE(ici - 4); });
  const [forme, origine] = [reels(3), reels(3)];
  const [finesses] = entiers(1);
  reels(finesses);
  const decalages = Array.from({ length: finesses }, () => reels(3));
  const nombres = entiers(finesses);
  const morceaux = nombres.flatMap((n, finesse) => {
    const axes = [entiers(n), entiers(n), entiers(n)];
    return entiers(n).map((taille, i) => ({ finesse, taille, case: axes.map((a) => a[i]) }));
  });
  let debut = finDesMorceaux - morceaux.reduce((t, m) => t + m.taille, 0);
  return { forme, origine, decalages, morceaux: morceaux.map((m) => { debut += m.taille; return { ...m, debut: debut - m.taille }; }) };
}

function decoder(draco, octets) {
  const [tampon, lecteur, forme] = [new draco.DecoderBuffer(), new draco.Decoder(), new draco.Mesh()];
  tampon.Init(new Int8Array(octets), octets.length);
  const etat = lecteur.DecodeBufferToMesh(tampon, forme);
  if (!etat.ok()) throw new Error(`Forme illisible : ${etat.error_msg()}`);
  const [places, coins] = [new draco.DracoUInt32Array(), new draco.DracoInt32Array()];
  lecteur.GetAttributeUInt32ForAllPoints(forme, lecteur.GetAttribute(forme, lecteur.GetAttributeId(forme, draco.POSITION)), places);
  const faces = Array.from({ length: forme.num_faces() }, (_, i) => { lecteur.GetFaceFromMesh(forme, i, coins); return [0, 1, 2].map((k) => coins.GetValue(k)); });
  return { places: Array.from({ length: places.size() }, (_, i) => places.GetValue(i)), faces };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const draco = await ouvrirDraco();
  const octets = readFileSync(path.join(DOSSIER, 'layers-mesh-0ae.shard'));
  const { sharding, transform } = JSON.parse(readFileSync(path.join(DOSSIER, 'descriptions/layers_mesh_info.json'), 'utf8'));
  const { ids, properties } = JSON.parse(readFileSync(path.join(DOSSIER, 'descriptions/layers_segment_properties_info.json'), 'utf8')).inline;
  const objets = lireIndex(octets, sharding.minishard_bits);
  const couches = ids.map((id, rang) => {
    const place = objets.get(Number(id));
    if (!place) throw new Error(`Couche absente : ${id}`);
    const { forme, origine, decalages, morceaux } = lireNotice(gunzipSync(octets.subarray(...place)), place[0]);
    const [points, faces] = [[], []];
    for (const m of morceaux.filter((x) => x.finesse === FINESSE && x.taille > 0)) {
      const { places, faces: coins } = decoder(draco, octets.subarray(m.debut, m.debut + m.taille));
      const depart = points.length / 3;
      // en micromètres : la fiche donne l'échelle de chaque axe en nanomètres
      points.push(...places.map((v, i) => +(((origine[i % 3] + decalages[FINESSE][i % 3] + forme[i % 3] * 2 ** FINESSE * (m.case[i % 3] + v / PAS_MAX)) * transform[5 * (i % 3)]) / 1000).toFixed(2)));
      faces.push(...coins.flat().map((c) => c + depart));
    }
    return { nom: properties[0].values[rang], points, faces };
  });
  writeFileSync(path.join(DOSSIER, 'derive/couches.json'), JSON.stringify(couches));
  console.log(couches.map((c) => `${c.nom} : ${c.faces.length / 3} triangles`).join('\n'));
}
