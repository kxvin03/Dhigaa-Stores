import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Contact Us',
  description:
    'Call, WhatsApp or email Dhigaa Fashions in Erode, Tamil Nadu. Our team helps with orders, custom stitching and bridal appointments 7 days a week.',
  path: '/contact',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
