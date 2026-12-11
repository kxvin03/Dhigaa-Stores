/**
 * Homepage content configuration — edit here, not inside components.
 *
 * Product names, prices, options and stock always come from the database via
 * `/api/products`. This file only holds editorial content (copy, curation,
 * media) that has no home in the product schema yet.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ASSETS NEEDED (replace the temporary values below when available)
 * ─────────────────────────────────────────────────────────────────────────────
 *  1. hero.image        — Wide (≥2400×1350) photo of the Erode store/showroom.
 *                         Currently a stock Unsplash saree photo.
 *  2. film.videoSrc     — Brand film, 16:9 MP4 (H.264) + WebM, ≤15 MB, 20–40 s,
 *                         plus a matching 1920×1080 poster (film.poster).
 *  3. reels[].videoSrc  — Five vertical 9:16 MP4 clips (≤6 MB each) with
 *                         posters and real durations.
 *  4. film.columns      — 6–10 brand-owned lifestyle photos (portrait 4:5).
 *  5. Product imagery   — Each product needs its own photography; the seeded
 *                         catalogue shares 13 stock images across 24 products.
 *  6. Rail cut-outs     — Transparent PNG/WebP of each garment on a hanger
 *                         (front + back) to replace the clipped photos.
 *  7. Look photography  — Full-length styled model photos, one per look.
 */

const u = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

export const hero = {
  /** TEMPORARY: replace with a photograph of the Dhigaa store. */
  image: u('photo-1610030469983-98e550d6193c', 2400),
  imageAlt: 'A crimson Kanchipuram silk saree with gold zari border, draped in soft light',
  eyebrow: 'Erode Atelier · Pure Zari · Handloom Silks',
  headlineLead: 'Where Grace',
  headlineAccent: 'Meets Grandeur.',
  body: 'Handwoven Kanchipuram silks, Chettinad cottons and bespoke bridal couture from the weavers of Tamil Nadu — where every thread has a story.',
  primaryCta: { label: 'Try the Look', href: '#looks' },
  secondaryCta: { label: 'Browse the Rail', href: '#rail' },
};

/** Decorative gold ticker under the hero. */
export const ticker: { title: string; text: string }[] = [
  { title: 'Try the Look', text: 'Sarees paired with temple jewellery' },
  { title: 'Pick a Silk', text: 'Kanchipuram, Banarasi, organza and more' },
  { title: 'The Rail', text: 'Every piece, hung side by side' },
  { title: 'Bridal', text: 'Muhurtham silks for the day that matters' },
  { title: 'Bespoke', text: 'Custom blouse stitching at our atelier' },
  { title: 'Visit Erode', text: 'See the weave in person' },
];

export const moods = {
  eyebrow: 'The Dhigaa Archive',
  lead: 'Six Moods.',
  accent: 'Timeless Drapes',
  note: 'Woven by hand, worn for a lifetime. Six ways into the collection — from everyday cottons to bridal silk.',
  /** Display order for the arches (category slugs from the database). */
  order: [
    'sarees',
    'bridal-wear',
    'salwar-suits',
    'kurtis',
    'kids-pattu-pavadai',
    'jewellery-accessories',
  ],
  /** Optional image overrides per category slug. */
  imageOverrides: {} as Record<string, string>,
};

export interface LookConfig {
  id: string;
  name: string;
  /** Hero product (shown in the carousel). */
  sareeSlug: string;
  /** Pieces that complete the look (any product slugs). */
  pieceSlugs: string[];
}

/** Styled pairings — editorial curation using real catalogue products. */
export const looks: LookConfig[] = [
  {
    id: 'crimson-muhurtham',
    name: 'Crimson Muhurtham',
    sareeSlug: 'aadya-royal-crimson-kanchipuram-silk',
    pieceSlugs: ['padmavathi-antique-kemp-choker', 'surya-antique-gold-oddiyanam'],
  },
  {
    id: 'peacock-festive',
    name: 'Peacock Festive',
    sareeSlug: 'mayura-teal-gold-pure-silk',
    pieceSlugs: ['lakshmi-kasu-mala-heritage'],
  },
  {
    id: 'golden-ivory-bride',
    name: 'Golden Ivory Bride',
    sareeSlug: 'thangam-golden-ivory-bridal-silk',
    pieceSlugs: [
      'padmavathi-antique-kemp-choker',
      'lakshmi-kasu-mala-heritage',
      'surya-antique-gold-oddiyanam',
    ],
  },
  {
    id: 'emerald-evening',
    name: 'Emerald Evening',
    sareeSlug: 'maragatham-emerald-green-banarasi',
    pieceSlugs: ['lakshmi-kasu-mala-heritage'],
  },
  {
    id: 'copper-reception',
    name: 'Copper Reception',
    sareeSlug: 'karpagam-black-copper-zari-silk',
    pieceSlugs: ['padmavathi-antique-kemp-choker'],
  },
  {
    id: 'lavender-day-wedding',
    name: 'Lavender Day Wedding',
    sareeSlug: 'manonmani-lavender-tissue-organza',
    pieceSlugs: ['padmavathi-antique-kemp-choker'],
  },
];

export const film = {
  eyebrow: 'The Dhigaa Film',
  lead: 'Feel the',
  accent: 'drape',
  /** Set to a hosted MP4/WebM URL (e.g. '/media/dhigaa-film.mp4') when available. */
  videoSrc: null as string | null,
  /** TEMPORARY poster. */
  poster: u('photo-1583391733956-3750e0ff4e8b', 1920),
  posterAlt: 'Teal silk saree with antique gold zari, photographed in natural light',
  cta: { label: 'Shop the Collection', href: '/shop' },
  /** Lifestyle images for the two scrolling side columns (TEMPORARY stock images). */
  columns: [
    [
      u('photo-1617627143750-d86bc21e42bb', 600),
      u('photo-1596783074418-c41ab81142bc', 600),
      u('photo-1519741497674-611481863552', 600),
      u('photo-1566737236500-c8ac43014a67', 600),
    ],
    [
      u('photo-1610030469668-932454b66dfd', 600),
      u('photo-1599643478518-a784e5dc4c8f', 600),
      u('photo-1610030469983-98e550d6193c', 600),
      u('photo-1490481651871-ab68de25d43d', 600),
    ],
  ],
};

export interface ReelConfig {
  id: string;
  /** Product featured in the reel — supplies title, fabric, poster and the shop link. */
  productSlug: string;
  /** Direct video file URL (MP4/WebM). Never an Instagram page URL. */
  videoSrc: string | null;
  /** Optional poster override; defaults to the product image. */
  poster?: string;
  /** e.g. "0:18" — shown only when known. */
  duration?: string;
}

export const reels = {
  eyebrow: 'The Dhigaa Reels',
  lead: 'Silk,',
  accent: 'in motion.',
  note: 'Drapes we love, up close. Reels play here as soon as the films are uploaded — until then, follow the atelier on Instagram.',
  instagramUrl: 'https://www.instagram.com/dhigaa_fashions/',
  items: [
    { id: 'reel-1', productSlug: 'aadya-royal-crimson-kanchipuram-silk', videoSrc: null },
    { id: 'reel-2', productSlug: 'deepa-sunlit-yellow-pochampally', videoSrc: null },
    { id: 'reel-3', productSlug: 'karpagam-black-copper-zari-silk', videoSrc: null },
    { id: 'reel-4', productSlug: 'poonkodi-mint-green-pure-silk', videoSrc: null },
    { id: 'reel-5', productSlug: 'meenakshi-coral-orange-bridal', videoSrc: null },
  ] as ReelConfig[],
};

export const bespokeServices = [
  {
    title: 'Custom Blouse Stitching',
    text: 'Submit measurements online; our tailors craft maggam, boat-neck and potli designs.',
    href: '/custom-stitching',
    cta: 'Start tailoring',
    icon: 'scissors',
  },
  {
    title: 'Bridal Consultation',
    text: 'Reserve a private appointment at our Erode atelier with a bridal stylist.',
    href: '/bridal-booking',
    cta: 'Book appointment',
    icon: 'sparkles',
  },
  {
    title: 'Live Video Shopping',
    text: 'See real drapes, pallus and textures on a WhatsApp video call.',
    href: '/live-video-shopping',
    cta: 'Schedule a call',
    icon: 'video',
  },
  {
    title: 'Doorstep Home Trial',
    text: 'Erode patrons can try selected sarees at home with a styling assistant.',
    href: '/home-trial',
    cta: 'Book home trial',
    icon: 'map',
  },
] as const;
