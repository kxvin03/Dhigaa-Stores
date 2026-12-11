export type CollectionCopy = { title: string; subtitle: string; description: string };

/** Hand-written headings for the main collections; other categories use their DB name. */
export const COLLECTION_COPY: Record<string, CollectionCopy> = {
  sarees: {
    title: 'Heritage Silk & Handloom Sarees',
    subtitle: 'Kanchipuram Silks & Chettinad Cottons',
    description: 'Master handloom drapes featuring pure mulberry silk, tested gold zari and iconic korvai temple borders from Tamil Nadu.',
  },
  'bridal-wear': {
    title: 'The Royal Muhurtham Bridal Trousseau',
    subtitle: 'Opulent Pure Gold 3G Zari & Zardozi Lehengas',
    description: 'Heirloom bridal creations designed to illuminate auspicious wedding milestones and cherished celebrations.',
  },
  'salwar-suits': {
    title: 'Regal Salwar Sets & Anarkalis',
    subtitle: 'Pure Chanderi Silk & Georgette Flared Ensembles',
    description: 'Fluid silhouettes crafted with delicate zardozi, hand embroidery and sheer scalloped dupattas.',
  },
  kurtis: {
    title: 'Handblock Kurtis & Artisanal Tunics',
    subtitle: 'Pure Cotton Silk & Breathable Everyday Luxury',
    description: 'Contemporary tunics adorned with subtle mirror work, resham threads and traditional motifs.',
  },
  'kids-pattu-pavadai': {
    title: 'Traditional Kids Pattu Pavadai',
    subtitle: 'Pure Silk Skirts & Blouses for Little Princesses',
    description: 'South Indian heirloom pavadai sets crafted with soft inner cotton linings and rich traditional zari borders.',
  },
};
