import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Shopping Bag',
  description:
    'Review the sarees and add-ons in your shopping bag.',
  path: '/cart',
  noIndex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
