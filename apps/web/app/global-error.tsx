'use client';
// Dernier recours : quand la mise en page elle-même échoue, cette page la remplace entièrement.
import type { ReactNode } from 'react';
import '@neuromiwa/ui/styles.css';
import './site.css';
import { PageErreur, useLangueDePage } from '../src/PageErreur';

export default function ErreurGenerale(): ReactNode {
  return <html lang={useLangueDePage()}><body><PageErreur /></body></html>;
}
