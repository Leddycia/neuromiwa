import type { ReactNode } from 'react';
import { remplir } from './navigation';
import type { Textes } from './textes';
import type { Navigation } from './textes/navigation';
import type { Ligne, Section } from './textes/pages';

// Les noms des boutons cités dans l'aide sont ceux des vrais boutons.
export const nomsDesBoutons = (textes: Textes, nav: Navigation): Readonly<Record<string, string>> => ({
  accueil: nav.accueil, quiz: nav.pages.quiz, aide: nav.pages.aide, cookies: nav.pages.cookies, cerveau: nav.echelles.cerveau ?? '', cortex: nav.echelles.cortex ?? '', neurone: nav.echelles.neurone ?? '', synapse: nav.echelles.synapse ?? '', canaux: nav.echelles.canaux ?? '',
  entrer: textes.boutons.entrer, sortir: textes.boutons.sortir, structures: textes.boutons.structures, miroir: textes.boutons.miroir, fermerMiroir: textes.boutons.fermerMiroir, reglerIA: textes.neuroneIA.bouton, menu: nav.menu,
  legere: textes.reglages.legere, texte: textes.reglages.texte, angle: textes.boutons.angle, incliner: textes.boutons.incliner,
});

interface Proprietes { readonly sections: readonly Section[]; readonly noms: Readonly<Record<string, string>>; readonly Titre?: 'h2' | 'h3' }

export function Contenu({ sections, noms, Titre = 'h2' }: Proprietes): ReactNode {
  const ecrire = (ligne: Ligne): ReactNode => (typeof ligne === 'string' ? remplir(ligne, noms) : ligne.map((m) => (typeof m === 'string' ? remplir(m, noms)
    : <a key={m.lien} href={m.lien}>{m.texte}</a>)));
  return sections.map((s, i) => (
    <section key={s.titre ?? i}>
      {s.titre ? <Titre>{s.titre}</Titre> : null}
      {s.lignes?.map((l, k) => <p key={k}>{ecrire(l)}</p>)}
      {s.liste ? <ul>{s.liste.map((l, k) => <li key={k}>{ecrire(l)}</li>)}</ul> : null}
    </section>
  ));
}
