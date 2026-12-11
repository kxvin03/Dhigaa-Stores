import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/seo/JsonLd';
import { getPublishedProductBySlug } from '@/lib/catalogServer';
import { FALLBACK_PRODUCT_IMAGE } from '@/lib/catalog';
import { SITE_NAME, absoluteUrl, breadcrumbJsonLd, pageMetadata, summarize } from '@/lib/seo';
import ProductPageClient from './ProductPageClient';

// Product pages are rendered on demand and cached for 5 minutes, so a busy
// product page costs one DB query per 5 minutes instead of one per visitor.
export const revalidate = 300;

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getPublishedProductBySlug(params.slug);
  if (!product) return { title: 'Saree not found', robots: { index: false } };

  const image = product.images[0]?.url || FALLBACK_PRODUCT_IMAGE;
  const description = summarize(
    `${product.name} in ${product.color}: ${product.fabric}${product.zariType ? ` with ${product.zariType}` : ''}. ${product.description}`
  );
  return pageMetadata({
    title: product.name,
    description,
    path: `/products/${product.slug}`,
    image,
  });
}

export default async function ProductPage({ params }: Props) {
  const product = await getPublishedProductBySlug(params.slug);
  if (!product) notFound();

  const url = absoluteUrl(`/products/${product.slug}`);
  const images = product.images.length > 0 ? product.images.map((i) => absoluteUrl(i.url)) : [FALLBACK_PRODUCT_IMAGE];
  const inStock = product.stock > 0 || product.variants.some((v) => v.stock > 0);

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: summarize(product.description, 500),
          sku: product.sku,
          image: images,
          url,
          color: product.color,
          material: product.fabric,
          category: product.category?.name,
          brand: { '@type': 'Brand', name: SITE_NAME },
          offers: {
            '@type': 'Offer',
            url,
            priceCurrency: 'INR',
            price: product.price,
            availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
            seller: { '@type': 'Organization', name: SITE_NAME },
          },
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Shop', path: '/shop' },
          ...(product.category ? [{ name: product.category.name, path: `/collections/${product.category.slug}` }] : []),
          { name: product.name, path: `/products/${product.slug}` },
        ])}
      />
      {/* JSON round-trip: the client component receives the same shape /api/products returns. */}
      <ProductPageClient initialProduct={JSON.parse(JSON.stringify(product))} />
    </>
  );
}
