import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/seo/JsonLd';
import { COLLECTION_COPY, type CollectionCopy } from '@/data/collections';
import { getCollection, getNewestProducts } from '@/lib/catalogServer';
import { breadcrumbJsonLd, pageMetadata, summarize } from '@/lib/seo';
import CollectionPageClient from './CollectionPageClient';

type Props = { params: { slug: string } };

/** Heading copy for a collection, or null if no such collection exists (-> 404). */
async function loadCollection(slug: string) {
  const key = slug.toLowerCase();
  const { category, products } = await getCollection(key);
  const copy = COLLECTION_COPY[key];
  if (!category && !copy) return null;
  const meta: CollectionCopy = copy ?? {
    title: category!.name,
    subtitle: 'Dhigaa Fashions Atelier',
    description:
      category!.description ||
      `Explore our ${category!.name.toLowerCase()} collection, handcrafted for Dhigaa Fashions in Erode, Tamil Nadu.`,
  };
  return { key, meta, products };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = await loadCollection(params.slug);
  if (!collection) return { title: 'Collection not found', robots: { index: false } };
  return pageMetadata({
    title: collection.meta.title,
    description: summarize(`${collection.meta.subtitle}. ${collection.meta.description}`),
    path: `/collections/${collection.key}`,
    image: collection.products[0]?.images[0]?.url ?? null,
  });
}

export default async function CollectionPage({ params }: Props) {
  const collection = await loadCollection(params.slug);
  if (!collection) notFound();

  // A collection with nothing in it yet shows our newest pieces rather than an empty grid.
  const isFallback = collection.products.length === 0;
  const products = isFallback ? await getNewestProducts(12) : collection.products;

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Shop', path: '/shop' },
          { name: collection.meta.title, path: `/collections/${collection.key}` },
        ])}
      />
      <CollectionPageClient
        meta={collection.meta}
        slug={collection.key}
        isFallback={isFallback}
        products={JSON.parse(JSON.stringify(products))}
      />
    </>
  );
}
