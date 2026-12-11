import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Bridal Trousseau Consultation',
  description:
    'Book a private bridal saree consultation at our Erode boutique or by live video. Pure Kanchipuram muhurtham sarees, reception wear and family ensembles.',
  path: '/bridal-booking',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
