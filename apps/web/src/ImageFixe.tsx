'use client';
// Une image à la place de la 3D : la structure choisie, ou une couche de l'entrée. La nouvelle paraît par-dessus la précédente.
import { useState, type ReactNode } from 'react';

interface Fixe { readonly nom: string; readonly texte: string } // le fichier, et ce qu'il montre ; texte vide : la page le dit déjà à côté
const DOSSIER = '/3d/legere-v1'; // préparé par scripts/preparer.mjs
const ETROIT = '(max-aspect-ratio: 4/5)';
const adresse = (nom: string, etroite: boolean): string => `${DOSSIER}/${nom}${etroite ? '-etroite' : ''}.webp`;

// Reçoit des images avant de les montrer, dans le format de cet écran. Une image manquante n'empêche pas les autres.
export async function chargerImages(noms: readonly string[]): Promise<void> {
  const { matches } = matchMedia(ETROIT);
  await Promise.allSettled(noms.map((nom) => {
    const image = new window.Image();
    image.src = adresse(nom, matches);
    return image.decode();
  }));
}

export function Image({ nom, texte, surArrivee, surEchec }: Fixe & { readonly surArrivee?: () => void; readonly surEchec?: () => void }): ReactNode {
  return (
    <picture>
      <source media={ETROIT} srcSet={adresse(nom, true)} />
      <img src={adresse(nom, false)} alt={texte} onLoad={surArrivee} onError={surEchec} />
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
