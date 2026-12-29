// Mesure le site sur un vrai téléphone Android branché en USB : fluidité, chaleur, capteurs.
// node tests/telephone/mesurer.mjs <acoups|capteurs|matrice|duree|entree|descente|faisceaux|cortex|neurone|synapse|molecules|graphique|ouverture> [secondes]
// N'ouvre et ne pilote que son propre onglet : les autres onglets du téléphone ne sont ni lus, ni touchés.
import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const ADB = process.env.ADB ?? path.join(process.env.LOCALAPPDATA ?? '', 'Android/Sdk/platform-tools/adb.exe');
const [PORT_SITE, PORT_CHROME] = [4180, 9333];
const SORTIE = path.join(import.meta.dirname, 'resultats'); // pas dans tests/resultats : Playwright le vide à chaque essai
const executer = promisify(execFile);
const adb = async (...args) => (await executer(ADB, args)).stdout.trim();
const attendre = (ms) => new Promise((r) => { setTimeout(r, ms); });

// Un lien avec Chrome : on envoie une commande, on attend sa réponse.
async function relier(chemin) {
  const lien = new WebSocket(`ws://127.0.0.1:${PORT_CHROME}${chemin}`);
  await new Promise((oui, non) => { lien.addEventListener('open', oui, { once: true }); lien.addEventListener('error', () => { non(new Error('Chrome du téléphone injoignable')); }, { once: true }); });
  const attentes = new Map();
  let numero = 0;
  lien.addEventListener('message', ({ data }) => { const m = JSON.parse(data); attentes.get(m.id)?.oui(m); attentes.delete(m.id); });
  lien.addEventListener('close', () => { attentes.forEach(({ non }) => { non(new Error('Lien coupé avec le téléphone')); }); });
  const envoyer = async (method, params = {}) => {
    numero += 1;
    const id = numero;
    const m = await new Promise((oui, non) => { attentes.set(id, { oui, non }); lien.send(JSON.stringify({ id, method, params })); });
    if (m.error) throw new Error(m.error.message);
    return m.result;
  };
  return { envoyer, fermer: () => { lien.close(); } };
}

// Chrome met parfois plusieurs secondes à s'ouvrir : on attend sa réponse au lieu d'abandonner.
async function attendreChrome() {
  for (let i = 0; i < 40; i += 1) {
    const reponse = await fetch(`http://127.0.0.1:${PORT_CHROME}/json/version`).catch(() => null);
    if (reponse?.ok) return reponse.json();
    await attendre(500);
  }
  throw new Error('Chrome du téléphone ne répond pas : l’ouvrir, écran déverrouillé, puis recommencer');
}

// Chrome sur Android refuse /json/new : l'onglet s'ouvre par le lien du navigateur.
async function ouvrirOnglet(adresse) {
  const { webSocketDebuggerUrl } = await attendreChrome();
  const chrome = await relier(new URL(webSocketDebuggerUrl).pathname);
  const { targetId } = await chrome.envoyer('Target.createTarget', { url: adresse });
  const page = await relier(`/devtools/page/${targetId}`);
  const { envoyer } = page;
  const evaluer = async (fonction, ...args) => {
    const r = await envoyer('Runtime.evaluate', { expression: `(${fonction})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  // Avant l'arrivée de la page, le navigateur refuse de lire ou d'écrire les réglages du site.
  for (let i = 0; i < 40 && !await evaluer(() => location.protocol === 'http:' && document.readyState === 'complete').catch(() => false); i += 1) await attendre(250);
  const fermer = async () => { page.fermer(); await chrome.envoyer('Target.closeTarget', { targetId }); chrome.fermer(); };
  const photo = async (nom) => { const { data } = await envoyer('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); await writeFile(path.join(SORTIE, `${nom}.jpg`), Buffer.from(data, 'base64')); };
  return { envoyer, evaluer, fermer, photo, aller: (url) => envoyer('Page.navigate', { url }) };
}

const attendre3D = async (onglet) => {
  for (let i = 0; i < 120; i += 1) {
    const phase = await onglet.evaluer(() => document.querySelector('.visite')?.dataset.phase).catch(() => null);
    if (phase === 'prete') {
      // Sans toucher l'écran, le téléphone s'éteindrait pendant la mesure. La demande s'arrête seule avec l'onglet.
      await onglet.evaluer(async () => { window.veille = await navigator.wakeLock.request('screen'); });
      return;
    }
    if (phase === 'panne') throw new Error('La 3D ne s’est pas chargée');
    await attendre(500);
  }
  throw new Error('3D trop longue à charger');
};

// Relève la durée de chaque image pendant un moment, dans la page.
const cadencer = async (secondes) => {
  const durees = [];
  await new Promise((fin) => {
    let avant = performance.now();
    const debut = avant;
    const image = (t) => { durees.push(t - avant); avant = t; if (t - debut < secondes * 1000) requestAnimationFrame(image); else fin(); };
    requestAnimationFrame(image);
  });
  const tri = durees.slice(1).toSorted((a, b) => a - b);
  const part = (p) => tri[Math.min(tri.length - 1, Math.floor(p * tri.length))];
  const total = tri.reduce((s, d) => s + d, 0);
  return { moyenne: 1000 * tri.length / total, mediane: 1000 / part(0.5), lentes5: 1000 / part(0.95), pire: tri.at(-1), sous30: tri.filter((d) => d > 34).reduce((s, d) => s + d, 0) / total, ...window.neuromiwa.infos() };
};
const rond = (n, d = 1) => Number(n.toFixed(d));
const resumer = ({ moyenne, mediane, lentes5, pire, sous30, rendu, triangles, finesse }) =>
  ({ rendu, triangles, finesse: rond(finesse, 2), 'i/s moyen': rond(moyenne), 'i/s médian': rond(mediane), 'i/s, 5 % les plus lentes': rond(lentes5), 'pire image (ms)': rond(pire, 0), 'temps sous 30 i/s (%)': rond(100 * sous30) });
const chaleur = async () => { const t = /temperature: (\d+)/.exec(await adb('shell', 'dumpsys', 'battery')); return t ? Number(t[1]) / 10 : null; };
// La surface chauffe avant la batterie : c'est elle qui fait ralentir le téléphone.
const surface = async () => { const t = [...(await adb('shell', 'dumpsys', 'thermalservice')).matchAll(/mValue=([\d.]+), mType=3/g)].map((m) => Number(m[1])); return t.length ? Math.max(...t) : null; };
const site = (options = '', echelle = 'cerveau') => `http://localhost:${PORT_SITE}/fr/${echelle}/${options}`;
// Sauf demande, l'entrée est déjà vue : sinon on mesurerait la tête à la place du cerveau.
const regler = (onglet, reglages) => onglet.evaluer((r) => { localStorage.setItem('neuromiwa.preferences', JSON.stringify(r)); }, { entreeVue: true, ...reglages });

async function capteurs(onglet) {
  await regler(onglet, { image: 'auto' });
  await onglet.aller('about:blank'); await onglet.aller(site());
  await attendre(800);
  await attendre3D(onglet);
  await attendre(1500);
  await onglet.photo('dehors');
  await onglet.evaluer(() => { window.neuromiwa.regarder('entree'); });
  await attendre(6500);
  await onglet.photo('dedans');
  return onglet.evaluer(async () => {
    const o = [], m = [];
    const surO = (e) => { o.push([e.timeStamp, e.alpha, e.beta, e.gamma, e.absolute]); };
    const surM = (e) => { m.push([e.timeStamp, e.accelerationIncludingGravity?.x ?? null, e.acceleration?.x ?? null, e.rotationRate?.alpha ?? null]); };
    addEventListener('deviceorientation', surO); addEventListener('devicemotion', surM);
    await new Promise((r) => { setTimeout(r, 4000); });
    removeEventListener('deviceorientation', surO); removeEventListener('devicemotion', surM);
    const ecartType = (v) => { const x = v.filter((n) => n !== null); const a = x.reduce((s, n) => s + n, 0) / x.length; return Math.sqrt(x.reduce((s, n) => s + (n - a) ** 2, 0) / x.length); };
    const rythme = (l) => l.length > 1 ? 1000 * (l.length - 1) / (l.at(-1)[0] - l[0][0]) : 0;
    return {
      ecran: [innerWidth, innerHeight, devicePixelRatio], memoireGo: navigator.deviceMemory, webgpu: 'gpu' in navigator && Boolean(await navigator.gpu.requestAdapter().catch(() => null)),
      orientation: { mesures: o.length, parSeconde: rythme(o), derniere: o.at(-1)?.slice(1), tremblementDegres: o.length ? [ecartType(o.map((x) => x[2])), ecartType(o.map((x) => x[3]))] : null },
      mouvement: { mesures: m.length, parSeconde: rythme(m), gravite: m.at(-1)?.[1] ?? null, acceleration: m.at(-1)?.[2] ?? null, rotation: m.at(-1)?.[3] ?? null },
    };
  });
}

const CAS = [
  ['150k WebGL 2', 'legere', '?webgl=1&finesse=1.5'], ['300k WebGL 2', 'fine', '?webgl=1&finesse=1.5'],
  ['150k WebGPU', 'legere', '?webgpu=1&finesse=1.5'], ['300k WebGPU', 'fine', '?webgpu=1&finesse=1.5'],
  ['150k WebGL 2, finesse 1', 'legere', '?webgl=1&finesse=1'], ['300k WebGL 2, finesse 1', 'fine', '?webgl=1&finesse=1'],
];
async function matrice(onglet, secondes) {
  const lignes = [];
  for (const [nom, image, options] of CAS) {
    await regler(onglet, { image });
    await onglet.aller('about:blank'); await onglet.aller(site(options));
    try {
      await attendre(800); await attendre3D(onglet); await attendre(2500);
      const dehors = await onglet.evaluer(cadencer, secondes);
      await onglet.photo(`${nom} dehors`);
      await onglet.evaluer(() => { window.neuromiwa.regarder('entree'); });
      const vol = await onglet.evaluer(cadencer, 5.5);
      const dedans = await onglet.evaluer(cadencer, secondes);
      await onglet.photo(`${nom} dedans`);
      for (const [ou, r] of [['dehors', dehors], ['entrée', vol], ['dedans', dedans]]) { lignes.push({ cas: nom, ou, ...resumer(r) }); }
    } catch (erreur) { lignes.push({ cas: nom, ou: 'échec', erreur: erreur.message }); }
    console.table(lignes.slice(-3));
  }
  return { chaleur: await chaleur(), lignes };
}

// Le vrai réglage du site, longtemps : la moitié dehors, la moitié dans le tissu, en alternance.
async function duree(onglet, secondes) {
  await regler(onglet, { image: 'auto', inclinaison: true });
  await onglet.aller('about:blank'); await onglet.aller(site());
  await attendre(800); await attendre3D(onglet);
  const lignes = [];
  for (let t = 0, dedans = false; t < secondes; t += 30, dedans = !dedans) {
    await onglet.evaluer((v) => { window.neuromiwa.regarder(v); }, dedans ? 'entree' : 'depart');
    const ligne = { t, ou: dedans ? 'dedans' : 'dehors', ...resumer(await onglet.evaluer(cadencer, 29)), 'batterie °C': await chaleur() };
    lignes.push(ligne);
    console.log(JSON.stringify(ligne));
  }
  return { lignes };
}

// Lance l'entrée et relève la durée de chaque image, couche par couche, jusqu'au cerveau.
const cadencerEntree = async () => {
  document.querySelector('.traversee .principal').click();
  const couches = new Map();
  await new Promise((fin) => {
    const debut = performance.now();
    let avant = debut;
    const image = (t) => {
      const { phase, traversee } = document.querySelector('.visite').dataset;
      const nom = document.querySelector('.couche-nom strong')?.textContent ?? (phase === 'prete' ? 'Tête' : 'Préparation, tête immobile');
      if (!couches.has(nom)) couches.set(nom, []);
      couches.get(nom).push(t - avant); // le plus léger possible : on mesure
      avant = t;
      if (traversee && t - debut < 60_000) requestAnimationFrame(image); else fin();
    };
    requestAnimationFrame(image);
  });
  return [...couches].map(([couche, d]) => {
    const total = d.reduce((s, x) => s + x, 0);
    return { ou: couche, secondes: Math.round(total / 100) / 10, 'i/s moyen': Math.round(10_000 * d.length / total) / 10, 'pire image (ms)': Math.round(Math.max(...d)), 'temps sous 30 i/s (%)': Math.round(1000 * d.filter((x) => x > 34).reduce((s, x) => s + x, 0) / total) / 10 };
  });
};

// Passe d'une échelle à l'autre par la barre des vues, comme un visiteur, et relève chaque image du passage.
async function suivre(onglet, chemin) {
  await onglet.evaluer((c) => {
    const lien = document.querySelector(`.echelles a[href="${c}"]`);
    if (!lien) throw new Error(`Lien absent : ${c}`);
    lien.click();
  }, chemin);
  const releve = await onglet.evaluer(cadencer, 5);
  const arrivee = await onglet.evaluer(() => window.neuromiwa.infos().scene);
  if (!chemin.includes(arrivee)) throw new Error(`Passage inachevé après 5 secondes : ${arrivee}`);
  return resumer(releve);
}

// Comme à une première visite : chaque programme de la carte graphique porte un nombre neuf, sans effet à l'écran,
// donc le téléphone ne peut pas reprendre celui qu'il a gardé. Les fichiers sont redemandés aussi. Rien n'est effacé dans Chrome.
async function commeUnePremiereVisite(onglet) {
  const n = 1 + Math.floor(Math.random() * 1e6);
  await onglet.envoyer('Network.enable'); await onglet.envoyer('Network.setCacheDisabled', { cacheDisabled: true });
  await onglet.envoyer('Page.enable');
  await onglet.envoyer('Page.addScriptToEvaluateOnNewDocument', { source: `{
    const envoyer = WebGL2RenderingContext.prototype.shaderSource;
    WebGL2RenderingContext.prototype.shaderSource = function (shader, source) {
      const sommets = this.getShaderParameter(shader, this.SHADER_TYPE) === this.VERTEX_SHADER;
      const garde = sommets ? 'if (gl_VertexID < -${n}) { gl_Position = vec4(0.0); return; }' : 'if (gl_FragCoord.x < -${n}.0) discard;';
      envoyer.call(this, shader, source.replace(/void main\\s*\\(\\s*(void)?\\s*\\)\\s*\\{/, (m) => m + garde));
    };
  }` });
}

// Une plongée, après un temps d'attente donné : quand tombent les images longues, et quel code les cause.
async function acoups(onglet, attente, neuf, [depart, arrivee] = ['cerveau', 'cortex']) {
  if (neuf) await commeUnePremiereVisite(onglet);
  await regler(onglet, { image: 'auto' });
  await onglet.aller('about:blank'); await onglet.aller(site('', depart));
  await attendre(800); await attendre3D(onglet);
  return onglet.evaluer(async (duree, chemin, scene) => {
    const debut = performance.now(), images = [], taches = [];
    let clic = null, arrive = null;
    new PerformanceObserver((l) => { l.getEntries().forEach((e) => { taches.push({ a: Math.round(e.startTime - debut), ms: Math.round(e.duration), rendu: Math.round(e.startTime + e.duration - e.renderStart), scripts: e.scripts.map((s) => `${s.invoker} ${Math.round(s.duration)} ms`).slice(0, 4) }); }); }).observe({ type: 'long-animation-frame' });
    await new Promise((fin) => {
      let avant = debut;
      const image = (t) => {
        if (t - avant > 60) images.push([Math.round(avant - debut), Math.round(t - avant)]);
        avant = t;
        if (clic === null && t - debut > duree * 1000) { clic = Math.round(t - debut); document.querySelector(`.echelles a[href="${chemin}"]`).click(); }
        if (clic !== null && arrive === null && window.neuromiwa.infos().scene === scene) arrive = Math.round(t - debut);
        if (t - debut < duree * 1000 + 6000) requestAnimationFrame(image); else fin();
      };
      requestAnimationFrame(image);
    });
    return { clic, arrive, images, taches: taches.filter((x) => x.ms > 60) };
  }, attente, `/fr/${arrivee}/`, arrivee);
}

// Du cerveau au cortex : la plongée, le fragment, une couche choisie, le miroir ouvert, puis le retour au cerveau.
async function cortex(onglet, secondes) {
  await regler(onglet, { image: 'auto' });
  await onglet.aller('about:blank'); await onglet.aller(site());
  await attendre(800); await attendre3D(onglet);
  await attendre(8000); // de l'extérieur, rien ne se prépare d'avance : le cortex se charge pendant la plongée
  const plongee = await suivre(onglet, '/fr/cortex/');
  const repos = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('cortex');
  await onglet.evaluer(() => { window.neuromiwa.choisir('couche-5'); });
  const couche = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('cortex couche 5');
  await onglet.evaluer(() => { window.neuromiwa.choisir(null); location.hash = '#miroir'; });
  await attendre(2000);
  const miroir = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('cortex miroir');
  await onglet.evaluer(() => { location.hash = ''; });
  await attendre(1500);
  const remontee = await suivre(onglet, '/fr/cerveau/');
  const releves = { plongee, repos, couche, miroir, remontee };
  console.table(releves);
  return { ...releves, chaleur: await chaleur() };
}

// Du tissu au neurone, par le cortex : la plongée, l'impulsion, le miroir ouvert, puis le retour au cerveau.
async function neurone(onglet, secondes, dejaOuvert = false) {
  if (!dejaOuvert) {
    await regler(onglet, { image: 'auto' });
    await onglet.aller('about:blank'); await onglet.aller(site());
    await attendre(800); await attendre3D(onglet);
  }
  await onglet.evaluer(() => { window.neuromiwa.regarder('entree'); });
  await attendre(12_000); // la descente dans le tissu, puis la préparation du cortex
  await onglet.photo('tissu');
  await suivre(onglet, '/fr/cortex/');
  await attendre(8000); // le neurone se prépare pendant qu'on regarde le cortex
  const plongee = await suivre(onglet, '/fr/neurone/');
  await onglet.evaluer(() => { for (let i = 0; i < 3; i += 1) setTimeout(() => { window.neuromiwa.agir(); }, i * 500); });
  const impulsion = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('neurone');
  await onglet.evaluer(() => { location.hash = '#miroir'; });
  await attendre(2000);
  const miroir = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('neurone miroir');
  await onglet.evaluer(() => { location.hash = ''; });
  await attendre(1500);
  const remontee = await suivre(onglet, '/fr/cerveau/');
  console.table([{ ou: 'plongée', ...plongee }, { ou: 'neurone', ...impulsion }, { ou: 'neurone, miroir ouvert', ...miroir }, { ou: 'remontée', ...remontee }]);
  return { plongee, impulsion, miroirNeurone: miroir, remontee };
}

// Du neurone à la synapse : la plongée, l'impulsion, le miroir ouvert, puis le retour au neurone.
async function synapse(onglet, secondes) {
  await regler(onglet, { image: 'auto' });
  await onglet.aller('about:blank'); await onglet.aller(site('', 'neurone'));
  await attendre(800); await attendre3D(onglet);
  await attendre(8000); // le temps de regarder le neurone, pendant que la synapse se prépare
  const plongee = await suivre(onglet, '/fr/synapse/');
  const repos = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('synapse');
  await onglet.evaluer(() => { window.neuromiwa.agir(); });
  const depart = resumer(await onglet.evaluer(cadencer, 3));
  await onglet.photo('synapse impulsion');
  const suite = resumer(await onglet.evaluer(cadencer, secondes));
  // La synapse forte porte le plus de récepteurs : c'est le cas le plus lourd.
  await onglet.evaluer(() => { document.querySelector('input[name="force"][value="forte"]').click(); });
  await attendre(1000);
  await onglet.evaluer(() => { window.neuromiwa.agir(); });
  const forte = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('synapse forte');
  await onglet.evaluer(() => { location.hash = '#miroir'; });
  await attendre(2000);
  const miroir = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('synapse miroir');
  await onglet.evaluer(() => { location.hash = ''; });
  await attendre(1500);
  const remontee = await suivre(onglet, '/fr/neurone/');
  const releves = { plongee, repos, depart, suite, forte, miroir, remontee };
  console.table(releves);
  return { ...releves, chaleur: await chaleur() };
}

// De la synapse aux molécules : la plongée, le geste, le miroir ouvert, puis le retour à la synapse.
async function molecules(onglet, secondes) {
  await regler(onglet, { image: 'auto' });
  await onglet.aller('about:blank'); await onglet.aller(site('', 'synapse'));
  await attendre(800); await attendre3D(onglet);
  await attendre(8000); // le temps de regarder la synapse, pendant que les molécules se préparent
  const plongee = await suivre(onglet, '/fr/canaux/');
  const repos = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('molecules');
  await onglet.evaluer(() => { window.neuromiwa.agir(); });
  const geste = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('molecules geste');
  await onglet.evaluer(() => { location.hash = '#miroir'; });
  await attendre(2000);
  const miroir = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('molecules miroir');
  await onglet.evaluer(() => { location.hash = ''; });
  await attendre(1500);
  const remontee = await suivre(onglet, '/fr/synapse/');
  const releves = { plongee, repos, geste, miroir, remontee };
  console.table(releves);
  return { ...releves, chaleur: await chaleur() };
}

// Les faisceaux et les artères, choisis dans le cerveau devenu transparent.
async function faisceaux(onglet, secondes) {
  await regler(onglet, { image: 'auto' });
  await onglet.aller('about:blank'); await onglet.aller(site());
  await attendre(800); await attendre3D(onglet);
  await attendre(3000);
  const releves = { cerveau: resumer(await onglet.evaluer(cadencer, secondes)) };
  for (const point of ['corps-calleux', 'voie-motrice-gauche', 'arteres', 'artere-cerebrale-moyenne-gauche']) {
    await onglet.evaluer((p) => { window.neuromiwa.choisir(p); }, point);
    await attendre(1700); // la caméra arrive
    releves[point] = resumer(await onglet.evaluer(cadencer, secondes));
    await onglet.photo(point);
  }
  console.table(releves);
  return { ...releves, chaleur: await chaleur() };
}

// Un doigt sur l'écran : il se pose, glisse, puis se lève. Le navigateur le traite comme un vrai toucher.
async function glisser(onglet, [x0, y0], [x1, y1], pas = 20) {
  const toucher = (type, points) => onglet.envoyer('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y]) => ({ x, y })) });
  await toucher('touchStart', [[x0, y0]]);
  for (let i = 1; i <= pas; i += 1) { await toucher('touchMove', [[x0 + ((x1 - x0) * i) / pas, y0 + ((y1 - y0) * i) / pas]]); await attendre(16); }
  await toucher('touchEnd', []);
}
const centre = (onglet, selecteur) => onglet.evaluer((s) => { const e = document.querySelector(s)?.getBoundingClientRect(); return e ? [e.x + e.width / 2, e.y + e.height / 2, e.width, e.height] : null; }, selecteur);
async function tapoter(onglet, selecteur) {
  const place = await centre(onglet, selecteur);
  if (!place) throw new Error(`Élément absent : ${selecteur}`);
  await glisser(onglet, place, place, 1);
  await attendre(700);
}

// Le graphique « femmes et hommes » : l'icône, la carte, le curseur au doigt, puis l'autre étude.
async function graphique(onglet, secondes) {
  await regler(onglet, { image: 'auto' });
  await onglet.aller('about:blank'); await onglet.aller(site('', 'cerveau/femmes-et-hommes'));
  await attendre(800); await attendre3D(onglet);
  await attendre(3000);
  const lire = () => onglet.evaluer(() => ({ carte: Boolean(document.querySelector('.carte')), volume: document.querySelector('.groupes input[type="range"]')?.value ?? null, phrase: document.querySelector('.groupes > p')?.textContent ?? null, defilement: document.querySelector('.carte')?.scrollTop ?? null }));
  const avant = await lire();
  await tapoter(onglet, '.repere[data-id="femmes-et-hommes"]');
  const ouverte = await lire();
  await onglet.photo('graphique carte');
  await onglet.evaluer(() => { document.querySelector('.groupes').scrollIntoView({ block: 'end' }); });
  await attendre(500);
  const poignee = () => onglet.evaluer(() => { const i = document.querySelector('.groupes input[type="range"]'), b = i.getBoundingClientRect(); return [b.x + 13 + ((b.width - 26) * (i.value - i.min)) / (i.max - i.min), b.y + b.height / 2]; });
  const [x, y] = await poignee();
  const cadence = onglet.evaluer(cadencer, secondes);
  await attendre(300);
  await glisser(onglet, [x, y], [x + 60, y], 60);
  const droite = await lire();
  await glisser(onglet, await poignee(), [x - 60, y], 60);
  const gauche = await lire();
  const pendant = resumer(await cadence);
  await onglet.photo('graphique curseur');
  await glisser(onglet, await poignee(), [x - 60, y + 90], 30); // vers le bas : la carte défile, le volume ne doit pas partir
  const vertical = await lire();
  await onglet.evaluer(() => { document.querySelector('.groupes').scrollIntoView({ block: 'end' }); });
  await tapoter(onglet, '.groupes label:has([value="tous-ages"])');
  const autre = await lire();
  await onglet.photo('graphique autre etude');
  const releves = { avant, ouverte, droite, gauche, vertical, autre, pendant };
  console.log(JSON.stringify(releves, null, 1));
  return { ...releves, chaleur: await chaleur() };
}

// Les cinq vues d'affilée, puis le retour en haut : celles déjà visitées restent en mémoire.
async function descente(onglet, secondes) {
  await regler(onglet, { image: 'auto' });
  await onglet.aller('about:blank'); await onglet.aller(site());
  await attendre(800); await attendre3D(onglet);
  await attendre(4000);
  const releves = {};
  for (const vue of ['cortex', 'neurone', 'synapse', 'canaux', 'cerveau']) {
    releves[`vers ${vue}`] = await suivre(onglet, `/fr/${vue}/`);
    await attendre(4000); // la vue suivante se prépare
    releves[vue] = resumer(await onglet.evaluer(cadencer, secondes));
  }
  console.table(releves);
  return { ...releves, chaleur: await chaleur() };
}

// Temps d'ouverture d'une page, sans rien garder en mémoire, dans ce seul onglet : par le câble USB, puis avec le débit d'une 4G ordinaire.
const DEBITS = [['câble USB', null], ['4G, 9 Mbit/s', { offline: false, latency: 85, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 }]];
async function ouverture(onglet) {
  await regler(onglet, { image: 'auto' });
  await onglet.envoyer('Network.enable'); await onglet.envoyer('Network.setCacheDisabled', { cacheDisabled: true });
  await onglet.envoyer('Page.enable');
  await onglet.envoyer('Page.addScriptToEvaluateOnNewDocument', { source: `new MutationObserver(() => {
    if (!window.pretA && document.querySelector('.visite')?.dataset.phase === 'prete') window.pretA = performance.now();
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-phase'] });` });
  const lignes = [];
  for (const [debit, limites] of DEBITS) {
    if (limites) await onglet.envoyer('Network.emulateNetworkConditions', limites);
    for (const echelle of ['cerveau', 'cortex', 'neurone', 'synapse', 'canaux']) {
      await onglet.aller('about:blank'); await attendre(500); await onglet.aller(site('', echelle));
      await attendre(800); await attendre3D(onglet);
      const vu = await onglet.evaluer(() => ({ premierAffichage: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null, pret: window.pretA ?? null, poids: performance.getEntriesByType('resource').reduce((s, e) => s + e.transferSize, 0) }));
      lignes.push({ debit, echelle, 'page visible (s)': vu.premierAffichage && rond(vu.premierAffichage / 1000), '3D prête (s)': vu.pret && rond(vu.pret / 1000), 'reçu (Mo)': rond(vu.poids / 1e6, 2) });
    }
  }
  console.table(lignes);
  return { lignes };
}

// Une première visite complète : l'entrée, les ondes, le miroir, puis le neurone. De quoi clore les lots 5, 6 et 7.
async function entree(onglet, secondes) {
  await regler(onglet, { image: 'auto', entreeVue: false });
  await onglet.aller('about:blank'); await onglet.aller(site());
  for (let i = 0; i < 80 && !await onglet.evaluer(() => document.querySelector('.visite')?.dataset.moteur === 'true').catch(() => false); i += 1) await attendre(500);
  const couches = await onglet.evaluer(cadencerEntree);
  console.table(couches);
  await attendre3D(onglet);
  const ondes = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('ondes');
  await onglet.evaluer(() => { location.hash = '#miroir'; });
  await attendre(2000);
  const miroir = resumer(await onglet.evaluer(cadencer, secondes));
  await onglet.photo('miroir');
  console.table([{ ou: 'ondes', ...ondes }, { ou: 'miroir ouvert', ...miroir }]);
  await onglet.evaluer(() => { location.hash = ''; });
  await attendre(1500);
  const suite = await neurone(onglet, secondes, true);
  return { couches, ondes, miroir, ...suite, chaleur: await chaleur() };
}

const [action = 'capteurs', temps, mode] = process.argv.slice(2);
const ACTIONS = { acoups: (o) => acoups(o, Number(temps ?? 8), mode === 'neuf'), capteurs: (o) => capteurs(o), matrice: (o) => matrice(o, Number(temps ?? 5)), duree: (o) => duree(o, Number(temps ?? 600)), entree: (o) => entree(o, Number(temps ?? 10)), faisceaux: (o) => faisceaux(o, Number(temps ?? 6)), cortex: (o) => cortex(o, Number(temps ?? 10)), neurone: (o) => neurone(o, Number(temps ?? 10)), synapse: (o) => synapse(o, Number(temps ?? 10)), descente: (o) => descente(o, Number(temps ?? 6)), molecules: (o) => molecules(o, Number(temps ?? 10)), graphique: (o) => graphique(o, Number(temps ?? 5)), ouverture: (o) => ouverture(o) };
if (!ACTIONS[action]) throw new Error(`Action inconnue : ${action}`);
const appareils = (await adb('devices')).split('\n').slice(1).filter((l) => /\tdevice$/.test(l.trim()));
if (appareils.length !== 1) throw new Error(`Il faut un seul téléphone autorisé, ${appareils.length} trouvé(s). Vérifier le débogage USB.`);
await mkdir(SORTIE, { recursive: true });
await adb('reverse', `tcp:${PORT_SITE}`, `tcp:${PORT_SITE}`);
await adb('forward', `tcp:${PORT_CHROME}`, 'localabstract:chrome_devtools_remote');
let onglet = null;
try {
  await adb('shell', 'am', 'start', '-n', 'com.android.chrome/com.google.android.apps.chrome.Main'); // Chrome doit être devant, écran déverrouillé
  await attendre(2500);
  const surfaceAvant = await surface();
  onglet = await ouvrirOnglet(site());
  const resultat = { quand: new Date().toISOString(), modele: await adb('shell', 'getprop', 'ro.product.model'), android: await adb('shell', 'getprop', 'ro.build.version.release'), surfaceAvant, ...await ACTIONS[action](onglet), surfaceApres: await surface() };
  await writeFile(path.join(SORTIE, `${action}.json`), `${JSON.stringify(resultat, null, 2)}\n`);
  console.log(JSON.stringify(resultat, null, 1));
} finally {
  await onglet?.fermer().catch(() => undefined);
  await adb('shell', 'input', 'keyevent', 'KEYCODE_HOME').catch(() => undefined); // sinon Chrome montre l'onglet précédent, qui peut s'animer et chauffer le téléphone
  await adb('forward', '--remove', `tcp:${PORT_CHROME}`).catch(() => undefined);
  await adb('reverse', '--remove', `tcp:${PORT_SITE}`).catch(() => undefined);
}
