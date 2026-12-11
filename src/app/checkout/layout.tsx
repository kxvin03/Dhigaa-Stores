import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Checkout',
  description:
    'Secure checkout for your Dhigaa Fashions order.',
  path: '/checkout',
  noIndex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
