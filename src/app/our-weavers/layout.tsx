import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Our Weavers & Heritage',
  description:
    'Meet the Tamil Nadu weaver families behind every Dhigaa saree, and learn how pure Kanchipuram silk and Chettinad cotton are woven by hand.',
  path: '/our-weavers',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
