import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Create an Account',
  description:
    'Create a Dhigaa Fashions account to track orders and earn loyalty points.',
  path: '/register',
  noIndex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
