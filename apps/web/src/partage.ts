// Ce que montrent les messageries et les réseaux quand on partage un lien, et l'icône gardée sur l'écran d'accueil.
import type { Metadata } from 'next';
import type { Langue } from '@neuromiwa/content/langues';

export const IMAGE_PARTAGE = { width: 1200, height: 630 } as const;
const REGIONS: Readonly<Record<Langue, string>> = { fr: 'fr_FR', ht: 'ht_HT', en: 'en_US' };

// Le titre et la description viennent de chaque page : une structure partagée porte son nom.
export function partage(langue: Langue, description: string): Pick<Metadata, 'icons' | 'openGraph' | 'twitter'> {
  return {
    icons: { icon: '/icone.svg', apple: '/icone-180.png' },
    openGraph: { type: 'website', siteName: 'Neuromiwa', locale: REGIONS[langue], images: [{ url: `/partage-${langue}.jpg`, ...IMAGE_PARTAGE, alt: description }] },
    twitter: { card: 'summary_large_image' },
  };
}
