import { describe, expect, it } from 'vitest';
import { LANGUES, lireGroupes } from '@neuromiwa/content';
import { dernierPas, pasDe, phrasePour, placeDe, remplir, surface, trait, VOLUME_DE_DEPART } from './groupes';
import { TEXTES } from './textes';

const { axe, etudes } = lireGroupes();
const [jeunes] = etudes;

describe('graphique des deux groupes', () => {
  it('place un volume sur l’axe, du premier au dernier pas', () => {
    expect([axe.debut, axe.fin].map((v) => [pasDe(axe, v), placeDe(axe, v)])).toEqual([[0, 0], [dernierPas(axe), 100]]);
    expect((VOLUME_DE_DEPART - axe.debut) % axe.pas).toBe(0);
  });
  it('trace une courbe, puis la ferme sur l’axe', () => {
    expect(trait([0, 1000, 500])).toBe('M0 100.0L1 6.0L2 53.0');
    expect(surface([0, 1000, 500])).toBe('M0 100.0L1 6.0L2 53.0L2 100L0 100Z');
  });
  it('dit la part de chaque groupe, avec les nombres de la langue', () => {
    if (!jeunes) throw new Error('étude absente');
    expect(phrasePour('{v} {f} {h}', 'fr', axe, jeunes, 1200)).toMatch(/^1\s200 78 23$/);
    expect(phrasePour('{v} {f} {h}', 'en', axe, jeunes, 1600)).toBe('1,600 100 100');
    expect(remplir('{a} {absent}', { a: 'x' })).toBe('x ');
  });
  it.each(LANGUES)('« %s » : des textes complets, le sexe déclaré, les limites, et rien d’interdit', (langue) => {
    const t = TEXTES[langue].groupes;
    const tout = [t.titre, t.etude, t.phrase, t.effectif, t.etudes, t.origine].join(' ');
    for (const [modele, cles] of [[t.phrase, ['v', 'f', 'h']], [t.ages, ['a', 'b']], [t.effectif, ['f', 'h', 'pays']]] as const) for (const c of cles) expect(modele).toContain(`{${c}}`);
    expect(Object.keys(t.pays)).toEqual(etudes.map((e) => e.id));
    expect(t.origine).toMatch(/a indiqué son sexe|reported their sex|di ki sèks/);
    expect(t.origine).toMatch(/ne se comparent pas|cannot be compared|pa ka konpare/);
    expect(t.origine.split(/\s+/).length).toBeLessThanOrEqual(80);
    expect(tout).not.toMatch(/intelligen|entèlijan|aptitud|talent|doué|gifted|inné|innate|supérieur|superior|aucune différence|no difference/i);
    if (langue === 'fr') expect(tout).not.toMatch(/ [:;!?%»]|« |[^\s][;!?]|'/);
    if (langue === 'en') expect(tout).not.toMatch(/ [:;!?%]|'/);
  });
});
