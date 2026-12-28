import type { Langue } from '@neuromiwa/content/langues';
import { en } from './en';
import { fr } from './fr';
import { ht } from './ht';
import type { Pages } from './type';

export type { Ligne, Morceau, Page, Section } from './type';
export const PAGES: Readonly<Record<Langue, Pages>> = { fr, ht, en };
