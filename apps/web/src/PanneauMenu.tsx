'use client';
import type { MouseEvent, ReactNode } from 'react';
import type { ChoixQualite } from '@neuromiwa/engine/qualite';
import { Choix, Panneau } from '@neuromiwa/ui';
import type { Langue } from '@neuromiwa/content/langues';
import { adresse } from './adresses';
import { ChoixLangue } from './ChoixLangue';
import { PAGES_DU_MENU } from './navigation';
import { changer, usePreferences, type Mouvement } from './preferences';
import type { Textes } from './textes';
import type { Navigation } from './textes/navigation';

const IMAGES = ['auto', 'legere', 'fine', 'texte'] as const satisfies readonly ChoixQualite[];

// Les liens demandés par la licence du modèle (CC BY 4.0 : auteur, source, licence).
const ORIGINES: Readonly<Record<string, readonly { readonly texte: string; readonly lien: string }[]>> = {
  cortex: [
    { texte: 'H01', lien: 'https://h01-release.storage.googleapis.com/landing.html' },
    { texte: 'Shapson-Coe et al., 2024', lien: 'https://doi.org/10.1126/science.adk4858' },
    { texte: 'CC BY 4.0', lien: 'https://creativecommons.org/licenses/by/4.0/' },
  ],
  neurone: [
    { texte: 'NeuroMorpho.Org', lien: 'https://neuromorpho.org/neuron_info.jsp?neuron_name=Fig1b_140312-1rm6_pyr' },
    { texte: 'Molnár et al., 2016', lien: 'https://doi.org/10.7554/eLife.18167' },
    { texte: 'CC BY 4.0', lien: 'https://creativecommons.org/licenses/by/4.0/' },
  ],
  synapse: [
    { texte: 'H01', lien: 'https://h01-release.storage.googleapis.com/landing.html' },
    { texte: 'Shapson-Coe et al., 2024', lien: 'https://doi.org/10.1126/science.adk4858' },
    { texte: 'CC BY 4.0', lien: 'https://creativecommons.org/licenses/by/4.0/' },
  ],
  canaux: [
    { texte: '6J8E', lien: 'https://www.rcsb.org/structure/6J8E' },
    { texte: '9O10', lien: 'https://www.rcsb.org/structure/9O10' },
    { texte: '7EOS', lien: 'https://www.rcsb.org/structure/7EOS' },
    { texte: 'CC0 1.0', lien: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  ],
};

interface Proprietes {
  readonly langue: Langue;
  readonly scene?: string | undefined; // absente : une page sans image, donc sans origine à citer
  readonly chemin: string;
  readonly ancre?: string; // gardée quand on change de langue
  readonly textes: Textes;
  readonly nav: Navigation;
  readonly ouvert: boolean;
  readonly surFermer: () => void;
  readonly surQuiz?: (e: MouseEvent) => void; // absent : le lien ouvre la page du quiz
  readonly surAide?: (e: MouseEvent) => void; // idem pour l'aide
  readonly surIncliner?: (() => void) | undefined; // absent : l'appareil ne s'incline pas, ou c'est déjà fait
  readonly surRevoir?: (() => void) | undefined; // absent : la scène n'a pas d'entrée
  readonly children?: ReactNode; // les pages légales, quand la page n'a pas de pied
}

// Tout ce qui ne sert pas à chaque instant, en une seule fenêtre : les autres pages, la langue, l'affichage, puis l'origine des images.
export function PanneauMenu({ langue, scene, chemin, ancre, textes, nav, ouvert, surFermer, surQuiz, surAide, surIncliner, surRevoir, children }: Proprietes): ReactNode {
  const { image, mouvement } = usePreferences();
  const t = textes.reglages;
  const origine = scene ? ORIGINES[scene] : undefined;
  const surPlace: Readonly<Partial<Record<typeof PAGES_DU_MENU[number], (e: MouseEvent) => void>>> = { ...(surQuiz && { quiz: surQuiz }), ...(surAide && { aide: surAide }) };
  const pages = [{ nom: nav.accueil, vers: adresse(langue), suivre: undefined }, ...PAGES_DU_MENU.map((p) => ({ nom: nav.pages[p], vers: adresse(langue, p), suivre: surPlace[p] }))].filter((p) => p.vers !== chemin);
  return (
    <Panneau titre={nav.menu} fermer={textes.boutons.fermer} ouvert={ouvert} surFermer={surFermer}>
      <ul className="menu-pages">{pages.map((p) => <li key={p.vers}><a className="bouton" href={p.vers} onClick={p.suivre}>{p.nom}</a></li>)}</ul>
      <ChoixLangue langue={langue} titre={textes.langues} chemin={chemin} ancre={ancre} />
      <Choix nom="image" legende={t.image} valeur={image} options={IMAGES.map((valeur) => ({ valeur, texte: t[valeur] }))} surChanger={(v) => { changer({ image: v }); }} />
      <Choix<Mouvement> nom="mouvement" legende={t.mouvement} valeur={mouvement} surChanger={(v) => { changer({ mouvement: v }); }}
        options={[{ valeur: 'appareil', texte: t.selonAppareil }, { valeur: 'reduit', texte: t.reduit }]} />
      {surIncliner || surRevoir ? (
        <p className="menu-gestes">
          {surIncliner ? <button type="button" onClick={surIncliner}>{textes.boutons.incliner}</button> : null}
          {surRevoir ? <button type="button" onClick={surRevoir}>{textes.traversee.revoir}</button> : null}
        </p>
      ) : null}
      {scene ? <><h3>{t.source}</h3><p>{t.credits[scene]}</p></> : null}
      {origine ? <ul className="sources">{origine.map((o) => <li key={o.lien}><a href={o.lien} target="_blank" rel="noopener noreferrer">{o.texte}</a></li>)}</ul> : null}
      {scene ? <p>{t.illustrations[scene]}</p> : null}
      <p>{t.medical}</p>
      {children}
    </Panneau>
  );
}
