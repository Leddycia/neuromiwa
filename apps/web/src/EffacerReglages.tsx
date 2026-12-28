'use client';
import { useState, type ReactNode } from 'react';
import { effacer } from './preferences';
import type { Navigation } from './textes/navigation';

export function EffacerReglages({ textes }: { readonly textes: Navigation['effacer'] }): ReactNode {
  const [reponse, setReponse] = useState('');
  return (
    <div className="effacer">
      <button type="button" onClick={() => { setReponse(effacer() ? textes.fait : textes.echec); }}>{textes.bouton}</button>
      <p role="status">{reponse}</p>
    </div>
  );
}
