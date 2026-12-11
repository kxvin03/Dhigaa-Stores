import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Saree Home Trial in Erode',
  description:
    'Choose up to 5 silk sarees and our stylist brings them to your home in Erode, so you and your family can try them before you buy.',
  path: '/home-trial',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
