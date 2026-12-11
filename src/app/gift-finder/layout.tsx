import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Saree Gift Finder',
  description:
    'Find the right handloom saree gift by occasion and budget, packed in our gold-embossed keepsake box with a handwritten note.',
  path: '/gift-finder',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
