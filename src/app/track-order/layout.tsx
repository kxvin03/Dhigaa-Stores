import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Track Your Order',
  description:
    'Track your Dhigaa Fashions order with your order number and the phone or email used at checkout, from tailoring to dispatch and delivery.',
  path: '/track-order',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
