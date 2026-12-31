import { describe, expect, it } from 'vitest';
import { planDuSite, robots } from './moteurs.mjs';

const SITE = 'https://exemple.test';
const page = (chemin, { cachee = false, langues = ['en', 'fr'] } = {}) => `<html><head>${cachee ? '<meta name="robots" content="noindex, nofollow"/>' : ''}<link rel="canonical" href="${SITE}${chemin}"/>`
  + `${langues.map((l) => `<link rel="alternate" hrefLang="${l}" href="${SITE}/${l}/"/>`).join('')}</head><body><script>"<meta name=\\"robots\\" content=\\"noindex\\"/>"</script></body></html>`;

describe('plan du site pour les moteurs de recherche', () => {
  it('liste les pages visibles, dans l’ordre, avec leurs autres langues', () => {
    const plan = planDuSite([page('/fr/'), page('/en/')]);
    expect(plan.adresses).toEqual([`${SITE}/en/`, `${SITE}/fr/`]);
    expect(plan.xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset /);
    expect(plan.xml).toContain(`<loc>${SITE}/fr/</loc><xhtml:link rel="alternate" hreflang="en" href="${SITE}/en/"/><xhtml:link rel="alternate" hreflang="fr" href="${SITE}/fr/"/>`);
  });
  it('n’y met ni une page cachée, ni une page sans adresse de référence', () => {
    const plan = planDuSite([page('/fr/'), page('/fr/temoin/', { cachee: true }), '<html><head></head></html>']);
    expect(plan.adresses).toEqual([`${SITE}/fr/`]);
    expect(plan.xml).not.toContain('temoin');
  });
  it('ne compte qu’une fois deux pages de même adresse', () => { expect(planDuSite([page('/fr/'), page('/fr/')]).adresses).toHaveLength(1); });
  it('ne rend aucun plan si toutes les pages sont cachées', () => { expect(planDuSite([page('/fr/', { cachee: true })])).toBeNull(); });
  it('annonce le plan dans robots.txt, seulement s’il existe', () => {
    expect(robots(planDuSite([page('/fr/')]))).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
    expect(robots(null)).toBe('User-agent: *\nAllow: /\n'); // jamais « Disallow » : un moteur doit lire la page pour voir la consigne « noindex »
  });
});
