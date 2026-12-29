'use client';
// Deux groupes qui se recouvrent, et un volume à choisir : le site ne montre jamais une moyenne seule.
import { useId, useState, type ReactNode } from 'react';
import type { Etude, Groupes, Langue } from '@neuromiwa/content';
import { Choix } from '@neuromiwa/ui';
import { dernierPas, HAUTEUR, pasDe, phrasePour, placeDe, remplir, surface, trait, VOLUME_DE_DEPART } from './groupes';
import { nombre } from './nombre';
import { useCalme } from './preferences';
import type { Textes } from './textes';

const GROUPES = ['femmes', 'hommes'] as const;
const REPERES = [800, 1000, 1200, 1400]; // cm³

interface Proprietes { readonly groupes: Groupes; readonly langue: Langue; readonly textes: Textes['groupes'] }

export function GraphiqueGroupes({ groupes: { axe, etudes }, langue, textes }: Proprietes): ReactNode {
  const [choix, choisirEtude] = useState<Etude['id']>('jeunes');
  const [volume, choisirVolume] = useState(VOLUME_DE_DEPART);
  const vue = useId();
  const calme = useCalme();
  const etude = etudes.find((e) => e.id === choix) ?? etudes[0];
  if (!etude) return null;
  const phrase = phrasePour(textes.phrase, langue, axe, etude, volume);
  const sommet = (g: (typeof GROUPES)[number]): number => (100 * etude[g].forme.indexOf(Math.max(...etude[g].forme))) / dernierPas(axe);
  return (
    <figure className="groupes" data-calme={calme} aria-labelledby={`${vue}-titre`}>
      <figcaption id={`${vue}-titre`}>{textes.titre}</figcaption>
      <Choix nom="etude" legende={textes.etude} valeur={etude.id} surChanger={choisirEtude}
        options={etudes.map((e) => ({ valeur: e.id, texte: remplir(textes.ages, { a: nombre(langue, e.ages[0]), b: nombre(langue, e.ages[1]) }) }))} />
      <div className="groupes-cadre">
        <div className="groupes-dessin" aria-hidden="true">
          <svg viewBox={`0 0 ${dernierPas(axe)} ${HAUTEUR}`} preserveAspectRatio="none">
            <clipPath id={vue}><rect width={pasDe(axe, volume)} height={HAUTEUR} /></clipPath>
            {GROUPES.map((g) => (
              <g key={g} className={g}>
                <path className="fond" d={surface(etude[g].forme)} />
                <path className="part" d={surface(etude[g].forme)} clipPath={`url(#${vue})`} />
                <path className="trait" d={trait(etude[g].forme)} />
              </g>
            ))}
          </svg>
          {/* Les places sont des attributs SVG : la protection du site refuse tout style écrit dans la page. */}
          <svg>
            <line className="groupes-curseur" x1={`${placeDe(axe, volume)}%`} x2={`${placeDe(axe, volume)}%`} y1="14" y2="100%" />
            {GROUPES.map((g) => (
              <svg key={g} className={g} x={`${sommet(g)}%`}>
                <path className="trait" d={g === 'femmes' ? 'M-40 8H-26' : 'M26 8H40'} />
                <text x={g === 'femmes' ? -45 : 45} y="13" textAnchor={g === 'femmes' ? 'end' : 'start'}>{textes[g]}</text>
              </svg>
            ))}
            <svg y="100%" className="groupes-reperes">
              {REPERES.map((r) => <text key={r} x={`${placeDe(axe, r)}%`} y="31" textAnchor="middle">{nombre(langue, r)}</text>)}
              <text x="100%" y="31" textAnchor="end">cm³</text>
            </svg>
          </svg>
        </div>
        <input type="range" min={axe.debut} max={axe.fin} step={axe.pas} value={volume} aria-label={textes.curseur} aria-valuetext={phrase}
          onChange={(e) => { choisirVolume(Number(e.target.value)); }} />
      </div>
      <p>{phrase}</p>
      <p className="carte-detail">{remplir(textes.effectif, { f: nombre(langue, etude.femmes.nombre), h: nombre(langue, etude.hommes.nombre), pays: textes.pays[etude.id] })}</p>
    </figure>
  );
}
