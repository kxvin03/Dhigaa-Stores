import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Live WhatsApp Video Shopping',
  description:
    'Shop our Erode boutique from anywhere by live WhatsApp video. A stylist drapes sarees, zooms into zari borders and answers your questions in real time.',
  path: '/live-video-shopping',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
