// Le plan du site (sitemap.xml) et robots.txt, tirés des pages construites : une page cachée n'y entre jamais, une nouvelle page y entre seule.
const REFERENCE = /<link rel="canonical" href="([^"]+)"/;
const AUTRE_LANGUE = /<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/gi;
const CACHEE = /<meta name="robots" content="[^"]*noindex/;

const entree = ([adresse, html]) => {
  const langues = [...html.matchAll(AUTRE_LANGUE)].map(([, langue, lien]) => `<xhtml:link rel="alternate" hreflang="${langue}" href="${lien}"/>`);
  return `<url><loc>${adresse}</loc>${langues.join('')}</url>`;
};

// « pages » : le contenu HTML de chaque page. Rend null si aucune ne doit être trouvée.
export function planDuSite(pages) {
  const visibles = new Map(pages.filter((html) => !CACHEE.test(html)).flatMap((html) => { const adresse = html.match(REFERENCE)?.[1]; return adresse ? [[adresse, html]] : []; }));
  if (visibles.size === 0) return null;
  const adresses = [...visibles.keys()].sort();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${adresses.map((a) => entree([a, visibles.get(a)])).join('\n')}\n</urlset>\n`;
  return { adresses, xml };
}

// Rien n'est interdit de lecture : un moteur doit ouvrir une page pour y voir la consigne « noindex ».
export const robots = (plan) => `User-agent: *\nAllow: /\n${plan ? `\nSitemap: ${new URL('/sitemap.xml', plan.adresses[0]).href}\n` : ''}`;
