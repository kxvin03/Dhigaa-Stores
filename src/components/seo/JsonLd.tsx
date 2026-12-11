import { jsonLdString } from '@/lib/seo';

/** Renders schema.org structured data. Safe for text that came from the DB. */
export default function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} />;
}
