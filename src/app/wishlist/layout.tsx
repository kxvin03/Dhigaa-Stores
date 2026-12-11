import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Your Wishlist',
  description: 'Sarees you have saved at Dhigaa Fashions.',
  path: '/wishlist',
  noIndex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
