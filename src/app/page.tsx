import type { Metadata } from 'next';
import HomePage from '@/components/home/HomePage';
import { SITE_URL } from '@/lib/seo';
import { getHomeCollections } from '@/lib/homeCollectionsServer';

export const metadata: Metadata = {
  // Uses the root layout's default title and description.
  alternates: { canonical: SITE_URL },
};

export default async function Page() {
  // Product rows are edited in Admin → Homepage Rows; their order and visibility in Admin → CMS.
  const collections = await getHomeCollections().catch((error) => {
    console.error('Could not load homepage rows', error);
    return [];
  });
  return <HomePage collections={collections} />;
}
