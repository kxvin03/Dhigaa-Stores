import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Order Confirmed',
  description:
    'Your Dhigaa Fashions order confirmation.',
  path: '/order-success',
  noIndex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
