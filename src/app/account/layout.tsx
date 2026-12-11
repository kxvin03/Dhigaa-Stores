import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'My Account',
  description:
    'Your Dhigaa Fashions orders, addresses and loyalty points.',
  path: '/account',
  noIndex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
