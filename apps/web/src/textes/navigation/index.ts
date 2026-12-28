import type { Langue } from '@neuromiwa/content/langues';
import { en } from './en';
import { fr, type Navigation } from './fr';
import { ht } from './ht';

export type { Navigation };
export const NAVIGATION: Readonly<Record<Langue, Navigation>> = { fr, ht, en };
