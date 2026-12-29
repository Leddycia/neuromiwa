'use client';
// Une image à la place de la 3D : la structure choisie, ou une couche de l'entrée. La nouvelle paraît par-dessus la précédente.
import { PAUSES_MS } from '@neuromiwa/engine/reprise';
import { useEffect, useState, type ReactNode } from 'react';
import { ETROIT, recevoir } from './images';

interface Fixe { readonly nom: string; readonly texte: string } // le fichier, et ce qu'il montre ; texte vide : la page le dit déjà à côté
const DOSSIER = '/3d/legere-v1'; // préparé par scripts/preparer.mjs
const adresse = (nom: string, etroite: boolean): string => `${DOSSIER}/${nom}${etroite ? '-etroite' : ''}.webp`;

// Reçoit des images avant de les montrer, dans le format de cet écran. Une image manquante n'empêche pas les autres.
export async function chargerImages(noms: readonly string[]): Promise<void> {
  const { matches } = matchMedia(ETROIT);
  await Promise.allSettled(noms.map((nom) => recevoir(adresse(nom, matches))));
}

export function Image({ nom, texte, surArrivee, surEchec }: Fixe & { readonly surArrivee?: () => void; readonly surEchec?: () => void }): ReactNode {
  const [reprises, setReprises] = useState(0);
  const [coupee, setCoupee] = useState(false);
  const pause = PAUSES_MS[reprises];
  useEffect(() => {
    if (!coupee || pause === undefined) return;
    const minuteur = setTimeout(() => { setCoupee(false); setReprises((n) => n + 1); }, pause);
    return () => { clearTimeout(minuteur); };
  }, [coupee, pause]);
  return (
    <picture key={reprises}>
      <source media={ETROIT} srcSet={adresse(nom, true)} />
      <img src={adresse(nom, false)} alt={texte} onLoad={surArrivee} onError={() => { if (pause === undefined) surEchec?.(); else setCoupee(true); }} />
    </picture>
  );
}

// Une image qui dit quelque chose est dans une région nommée : un lecteur d'écran y va directement.
export function Cadre({ titre, children }: { readonly titre?: string | undefined; readonly children: ReactNode }): ReactNode {
  return titre ? <section className="fixe" aria-label={titre}>{children}</section> : <div className="fixe">{children}</div>;
}

export function ImageFixe({ nom, texte, titre }: Fixe & { readonly titre?: string | undefined }): ReactNode {
  const [pile, setPile] = useState<readonly string[]>([nom]);
  const [arrivees, setArrivees] = useState<readonly string[]>([]);
  const [absente, setAbsente] = useState<string | null>(null);
  if (pile.at(-1) !== nom) setPile([...pile.filter((n) => n !== nom), nom].slice(-2));
  if (absente === nom) return null; // hors ligne : l'image générale de l'échelle reste
  return (
    <Cadre titre={titre}>
      {pile.map((n) => (
        <div key={n} data-arrivee={arrivees.includes(n)}>
          <Image nom={n} texte={n === nom ? texte : ''} surArrivee={() => { setArrivees((avant) => [...avant.filter((a) => a !== n), n]); }} surEchec={() => { setAbsente(n); }} />
        </div>
      ))}
    </Cadre>
  );
}
