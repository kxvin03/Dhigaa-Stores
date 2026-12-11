import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Shipping, Delivery & Returns',
  description:
    'Delivery times, same-day delivery in Erode, shipping charges across India, and how returns and exchanges work at Dhigaa Fashions.',
  path: '/shipping-and-returns',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
