// Le contour d'une tache dans une grille de points : flou, ligne à mi-hauteur, puis moins de points. Calculs purs.
const NIVEAU = 0.5;
const ECART_MAX_MM = 0.45; // en simplifiant, la ligne ne bouge pas de plus
const TACHE_MIN_MM2 = 40; // une tache plus petite ne se verrait pas

// Flou en cloche, dans un sens puis dans l'autre.
export function flouter(valeurs, largeur, hauteur, sigma) {
  const n = Math.max(1, Math.ceil(sigma * 2.5));
  const brut = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-((i - n) ** 2) / (2 * sigma ** 2)));
  const total = brut.reduce((s, v) => s + v, 0);
  const poids = brut.map((v) => v / total);
  const passer = (source, pas, longueur, debutDe, nombre) => {
    const sortie = new Float32Array(source.length);
    for (let ligne = 0; ligne < nombre; ligne += 1) {
      const debut = debutDe(ligne);
      for (let i = 0; i < longueur; i += 1) {
        let somme = 0;
        for (let k = -n; k <= n; k += 1) if (i + k >= 0 && i + k < longueur) somme += source[debut + (i + k) * pas] * poids[k + n];
        sortie[debut + i * pas] = somme;
      }
    }
    return sortie;
  };
  return passer(passer(valeurs, 1, largeur, (y) => y * largeur, hauteur), largeur, hauteur, (x) => x, largeur);
}

const aireDe = (ligne) => ligne.reduce((s, [x, y], i) => { const [a, b] = ligne[(i + 1) % ligne.length]; return s + x * b - a * y; }, 0) / 2;

// Douglas et Peucker : garde le point le plus éloigné de la corde, puis recommence de chaque côté.
export function simplifier(ligne, ecart) {
  if (ligne.length < 3) return ligne;
  const [[ax, ay], [bx, by]] = [ligne[0], ligne.at(-1)];
  const longueur = Math.hypot(bx - ax, by - ay);
  const loin = ligne.map(([x, y]) => (longueur === 0 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / longueur));
  const pire = loin.reduce((m, v, i) => (v > loin[m] ? i : m), 0);
  if (loin[pire] <= ecart) return [ligne[0], ligne.at(-1)];
  return [...simplifier(ligne.slice(0, pire + 1), ecart).slice(0, -1), ...simplifier(ligne.slice(pire), ecart)];
}

// Suit la ligne à mi-hauteur, case par case. Rend des boucles fermées, en points de la grille.
export function contours(valeurs, largeur, hauteur, parMm) {
  const suivants = new Map();
  const lire = (x, y) => valeurs[y * largeur + x];
  const milieu = (x1, y1, x2, y2) => { const [a, b] = [lire(x1, y1), lire(x2, y2)]; const t = (NIVEAU - a) / (b - a); return { cle: `${x1} ${y1} ${x2} ${y2}`, point: [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t] }; };
  for (let y = 0; y + 1 < hauteur; y += 1) {
    for (let x = 0; x + 1 < largeur; x += 1) {
      const [hg, hd, bd, bg] = [lire(x, y), lire(x + 1, y), lire(x + 1, y + 1), lire(x, y + 1)].map((v) => v >= NIVEAU);
      const cotes = { h: () => milieu(x, y, x + 1, y), d: () => milieu(x + 1, y, x + 1, y + 1), b: () => milieu(x, y + 1, x + 1, y + 1), g: () => milieu(x, y, x, y + 1) };
      const relier = (de, vers) => { const depart = cotes[de](); suivants.set(depart.cle, { ...depart, vers: cotes[vers]().cle }); };
      const cas = (hg ? 8 : 0) + (hd ? 4 : 0) + (bd ? 2 : 0) + (bg ? 1 : 0); // l'intérieur reste à droite du chemin
      const routes = { 1: ['bg'], 2: ['db'], 3: ['dg'], 4: ['hd'], 5: ['hg', 'bd'], 6: ['hb'], 7: ['hg'], 8: ['gh'], 9: ['bh'], 10: ['gb', 'dh'], 11: ['dh'], 12: ['gd'], 13: ['bd'], 14: ['gb'] }[cas] ?? [];
      routes.forEach(([de, vers]) => relier(de, vers));
    }
  }
  const boucles = [];
  while (suivants.size > 0) {
    const boucle = [];
    let cle = suivants.keys().next().value;
    while (suivants.has(cle)) { const pas = suivants.get(cle); suivants.delete(cle); boucle.push(pas.point); cle = pas.vers; }
    boucles.push(boucle);
  }
  return boucles.filter((b) => Math.abs(aireDe(b)) / parMm ** 2 >= TACHE_MIN_MM2).map((b) => {
    const moitie = Math.floor(b.length / 2);
    return [...simplifier(b.slice(0, moitie + 1), ECART_MAX_MM * parMm).slice(0, -1), ...simplifier([...b.slice(moitie), b[0]], ECART_MAX_MM * parMm).slice(0, -1)];
  });
}
