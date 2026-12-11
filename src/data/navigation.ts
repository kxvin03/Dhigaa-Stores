/**
 * Header menus (desktop dropdowns / mega menus) and the mobile drawer. Links into
 * /shop use the filter query parameters defined in src/lib/facets.ts
 * (category, fabric, occasion, color, sale, sort).
 */

export interface NavLink {
  label: string;
  href: string;
}

export interface NavGroup {
  /** Column heading (shown in spaced uppercase). */
  title: string;
  /** Makes the heading itself a link. A heading with an href and no links is a link-only heading. */
  href?: string;
  links?: NavLink[];
  /** Mega menu column (0-based) to place this group in; groups sharing a column stack. Defaults to its own column. */
  column?: number;
}

export interface NavItem {
  label: string;
  href: string;
  /** Menu style. Default: one group → 'dropdown', more than one → 'mega'. */
  menu?: 'dropdown' | 'mega';
  /** No groups = a plain link. */
  groups?: NavGroup[];
}

export function menuType(item: NavItem): 'dropdown' | 'mega' | null {
  if (!item.groups?.length) return null;
  return item.menu ?? (item.groups.length > 1 ? 'mega' : 'dropdown');
}

/** Groups bucketed into mega-menu columns, in order. */
export function megaColumns(groups: NavGroup[]): NavGroup[][] {
  const columns: NavGroup[][] = [];
  groups.forEach((g, i) => {
    const col = g.column ?? i;
    (columns[col] ||= []).push(g);
  });
  return columns.filter(Boolean);
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: 'Sarees',
    href: '/collections/sarees',
    groups: [
      {
        title: 'By fabric',
        links: [
          { label: 'Kanchipuram Silk', href: '/shop?category=sarees&fabric=kanchipuram' },
          { label: 'Soft Silk', href: '/shop?category=sarees&fabric=soft-silk' },
          { label: 'Chettinad Cotton', href: '/shop?category=sarees&fabric=chettinad-cotton' },
          { label: 'Organza & Tissue', href: '/shop?category=sarees&fabric=organza' },
          { label: 'Pochampally', href: '/shop?category=sarees&fabric=pochampally' },
          { label: 'Katan & Banarasi', href: '/shop?category=sarees&fabric=katan' },
        ],
      },
      {
        title: 'By occasion',
        links: [
          { label: 'Wedding & Bridal', href: '/shop?category=sarees&occasion=wedding' },
          { label: 'Festive', href: '/shop?category=sarees&occasion=festive' },
          { label: 'Party & Evening', href: '/shop?category=sarees&occasion=party' },
          { label: 'Daily & Work', href: '/shop?category=sarees&occasion=casual' },
        ],
      },
      {
        title: 'By colour',
        links: [
          { label: 'Red & Maroon', href: '/shop?category=sarees&color=red' },
          { label: 'Pink & Peach', href: '/shop?category=sarees&color=pink' },
          { label: 'Green', href: '/shop?category=sarees&color=green' },
          { label: 'Blue & Teal', href: '/shop?category=sarees&color=blue' },
          { label: 'Gold & Ivory', href: '/shop?category=sarees&color=gold' },
        ],
      },
      { title: 'New arrivals', href: '/shop?category=sarees&sort=newest', column: 3 },
      { title: 'Best sellers', href: '/shop?category=sarees&sort=bestseller', column: 3 },
      { title: 'Sale', href: '/shop?category=sarees&sale=1', column: 3 },
      { title: 'All sarees', href: '/collections/sarees', column: 3 },
    ],
  },
  {
    label: 'Bridal',
    href: '/collections/bridal-wear',
    groups: [
      {
        title: 'Bridal',
        href: '/collections/bridal-wear',
        links: [
          { label: 'Bridal sarees & lehengas', href: '/collections/bridal-wear' },
          { label: 'Muhurtham silks', href: '/shop?occasion=wedding&fabric=kanchipuram' },
          { label: 'Temple jewellery', href: '/collections/jewellery-accessories' },
        ],
      },
      {
        title: 'Services',
        links: [
          { label: 'Book a bridal consultation', href: '/bridal-booking' },
          { label: 'Custom blouse stitching', href: '/custom-stitching' },
          { label: 'Live video shopping', href: '/live-video-shopping' },
        ],
      },
    ],
  },
  {
    label: 'Suits & Kurtis',
    href: '/collections/salwar-suits',
    groups: [
      {
        title: 'Suits & Kurtis',
        links: [
          { label: 'Salwar suits & anarkalis', href: '/collections/salwar-suits' },
          { label: 'Kurtis & tunics', href: '/collections/kurtis' },
          { label: 'Chanderi sets', href: '/shop?fabric=chanderi' },
          { label: 'Georgette & chiffon', href: '/shop?fabric=georgette' },
        ],
      },
    ],
  },
  { label: 'Kids', href: '/collections/kids-pattu-pavadai' },
  { label: 'Jewellery', href: '/collections/jewellery-accessories' },
  {
    label: 'Shop',
    href: '/shop',
    groups: [
      {
        title: 'Shop',
        href: '/shop',
        links: [
          { label: 'New arrivals', href: '/shop?sort=newest' },
          { label: 'Best sellers', href: '/shop?sort=bestseller' },
          { label: 'Sale', href: '/shop?sale=1' },
          { label: 'Gift finder', href: '/gift-finder' },
        ],
      },
      {
        title: 'Occasions',
        links: [
          { label: 'Wedding & Bridal', href: '/shop?occasion=wedding' },
          { label: 'Festive', href: '/shop?occasion=festive' },
          { label: 'Party & Evening', href: '/shop?occasion=party' },
          { label: 'Daily & Work', href: '/shop?occasion=casual' },
          { label: 'Gifting', href: '/shop?occasion=gifting' },
        ],
      },
    ],
  },
  {
    label: 'Services',
    href: '/custom-stitching',
    groups: [
      {
        title: 'At your service',
        links: [
          { label: 'Custom blouse stitching', href: '/custom-stitching' },
          { label: 'Bridal consultation', href: '/bridal-booking' },
          { label: 'Live video shopping', href: '/live-video-shopping' },
          { label: 'Doorstep home trial (Erode)', href: '/home-trial' },
          { label: 'Visit our store', href: '/visit-store' },
        ],
      },
    ],
  },
];
