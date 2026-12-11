import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Visit Our Erode Boutique',
  description:
    'Directions, opening hours and contact details for the Dhigaa Fashions boutique in Erode, Tamil Nadu. See and feel pure silk sarees in person.',
  path: '/visit-store',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
