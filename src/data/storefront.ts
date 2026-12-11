/**
 * Editorial content for the retail homepage (sale banners, intro, spotlight tiles,
 * product rows, testimonials). Product names, prices and stock always come from
 * the database; this file only holds copy, curation and media.
 *
 * TEMPORARY MEDIA: the images are stock Unsplash photos, the same ones the seed
 * data uses. Replace them with Dhigaa's own photography before launch.
 */

const u = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

export interface HeroSlide {
  image: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  text: string;
  cta: { label: string; href: string };
  /** Text block position over the image on desktop. */
  align: 'left' | 'right' | 'center';
}

export const heroSlides: HeroSlide[] = [
  {
    image: u('photo-1610030469983-98e550d6193c', 2400),
    imageAlt: 'A woman in a purple silk saree with a wide gold zari border',
    eyebrow: 'The festive edit is live',
    title: 'Handwoven silks for every celebration',
    text: 'Kanchipuram, soft silk and Chettinad cotton sarees, woven by the master weavers of Tamil Nadu.',
    cta: { label: 'Shop sarees', href: '/collections/sarees' },
    align: 'left',
  },
  {
    image: u('photo-1617627143750-d86bc21e42bb', 2400),
    imageAlt: 'A woman in a pink and red silk saree with gold jewellery',
    eyebrow: 'Bridal trousseau 2026',
    title: 'Muhurtham silks, made to be remembered',
    text: 'Heirloom bridal sarees with pure zari, plus a private styling appointment at our Erode store.',
    cta: { label: 'Shop bridal', href: '/collections/bridal-wear' },
    align: 'right',
  },
  {
    image: u('photo-1583391733956-3750e0ff4e8b', 2400),
    imageAlt: 'A woman in a flowing white anarkali set with a sheer dupatta',
    eyebrow: 'New arrivals',
    title: 'Salwar sets & kurtis for everyday grace',
    text: 'Chanderi, georgette and cotton-silk sets with hand embroidery. Use code DHIGAA10 on orders above ₹5,000.',
    cta: { label: 'Shop new arrivals', href: '/shop?sort=newest' },
    align: 'left',
  },
];

export const brandIntro = {
  title: 'Handloom, straight from the weavers of Tamil Nadu',
  text: 'Dhigaa Fashions brings you pure silk and cotton sarees, bridal wear, salwar sets and kids’ pattu pavadai from our atelier in Erode. Every piece is checked by hand before it ships, and we stitch blouses to your measurements.',
  link: { label: 'Meet our weavers', href: '/our-weavers' },
};

export interface SpotlightTile {
  image: string;
  imageAlt: string;
  title: string;
  text: string;
  shopThis: string;
  shopAll: string;
}

export const spotlightTiles: SpotlightTile[] = [
  {
    image: u('photo-1617627143750-d86bc21e42bb', 1400),
    imageAlt: 'A woman in a pink and red silk saree with a gold border',
    title: 'Pure Kanchipuram Silk',
    text: 'Temple borders, korvai weave and tested zari.',
    shopThis: '/shop?fabric=kanchipuram',
    shopAll: '/collections/sarees',
  },
  {
    image: u('photo-1583391733956-3750e0ff4e8b', 1400),
    imageAlt: 'A woman in a flowing white anarkali set',
    title: 'Chanderi & Georgette Sets',
    text: 'Salwar suits and anarkalis with hand embroidery.',
    shopThis: '/shop?category=salwar-suits&fabric=chanderi,georgette',
    shopAll: '/collections/salwar-suits',
  },
];

/** Order of the category tiles; categories not listed follow in catalog order. */
export const categoryOrder = [
  'sarees',
  'bridal-wear',
  'salwar-suits',
  'kurtis',
  'kids-pattu-pavadai',
  'jewellery-accessories',
];

/**
 * PLACEHOLDER quotes: replace with real, attributed customer reviews before launch.
 * They are labelled on the page as sample reviews until then.
 */
export const testimonials = {
  isSample: true,
  items: [
    { quote: 'The zari is even richer in person. My saree arrived well packed, two days earlier than promised.', name: 'Sample review', place: 'Chennai' },
    { quote: 'They stitched my blouse to measure and the fit was perfect the first time.', name: 'Sample review', place: 'Coimbatore' },
    { quote: 'A video call from the store helped me choose the right colour for my daughter’s wedding.', name: 'Sample review', place: 'Bengaluru' },
  ],
};

/** Shown in the quick view and product page offer box. Keep in step with Admin → Coupons. */
export const offer = {
  title: 'Extra savings',
  text: 'Use code DHIGAA10 for 10% off orders above ₹5,000 (up to ₹2,000 off).',
};

export const socialLinks = [
  { label: 'Instagram', href: 'https://www.instagram.com/dhigaa_fashions/' },
];
