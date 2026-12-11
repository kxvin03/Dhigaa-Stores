import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Custom Blouse Stitching in Erode',
  description:
    'Made-to-measure saree blouses and salwars stitched by our master tailors in Erode. Submit your measurements online and choose your neck and sleeve design.',
  path: '/custom-stitching',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
