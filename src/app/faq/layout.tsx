import { pageMetadata } from '@/lib/seo';
import JsonLd from '@/components/seo/JsonLd';
import { FAQS } from '@/data/faqs';

export const metadata = pageMetadata({
  title: 'Frequently Asked Questions',
  description:
    'Answers about our handloom silk sarees, silk authenticity, custom stitching, delivery times, returns and boutique services at Dhigaa Fashions, Erode.',
  path: '/faq',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQS.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        }}
      />
      {children}
    </>
  );
}
