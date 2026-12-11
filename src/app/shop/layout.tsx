import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Shop Kanchipuram Silk & Chettinad Cotton Sarees',
  description:
    'Browse handwoven pure Kanchipuram silk, Chettinad cotton and bridal sarees from Erode. Filter by fabric, occasion and colour, with delivery across India.',
  path: '/shop',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
