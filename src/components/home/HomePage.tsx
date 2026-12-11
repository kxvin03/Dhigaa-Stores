'use client';

import React, { useMemo } from 'react';
import { useCatalog } from '@/hooks/useCatalog';
import { useStoreSettings } from '@/context/StoreConfigContext';
import type { HomeSectionId } from '@/lib/storeConfigShared';
import { ProductOverlayProvider } from '@/components/home/ProductOverlayContext';
import HeroShowroom from '@/components/home/HeroShowroom';
import MoodArches from '@/components/home/MoodArches';
import TryTheLook from '@/components/home/TryTheLook';
import PickASilk from '@/components/home/PickASilk';
import ClothingRail from '@/components/home/ClothingRail';
import BrandFilm from '@/components/home/BrandFilm';
import ReelCarousel from '@/components/home/ReelCarousel';
import FeaturedCollection from '@/components/home/FeaturedCollection';
import SaleHero from '@/components/home/retail/SaleHero';
import BrandIntro from '@/components/home/retail/BrandIntro';
import CategoryStrip from '@/components/home/retail/CategoryStrip';
import SpotlightTiles from '@/components/home/retail/SpotlightTiles';
import ProductRow from '@/components/home/retail/ProductRow';
import TrustStrip from '@/components/home/retail/TrustStrip';
import Testimonials from '@/components/home/retail/Testimonials';
import {
  collectionKeyFromSection,
  selectCollectionProducts,
  withAllCollections,
  type HomeCollectionData,
} from '@/lib/homeCollections';

export default function HomePage({ collections }: { collections: HomeCollectionData[] }) {
  const { products, status } = useCatalog();
  // Order and visibility are managed in Admin → CMS → Homepage Sections.
  const { homeSections } = useStoreSettings();
  const byKey = useMemo(() => new Map(collections.map((c) => [c.key, c])), [collections]);
  const sections = useMemo(
    () => withAllCollections(homeSections, collections.map((c) => c.key)),
    [homeSections, collections]
  );

  const render = (sectionId: string) => {
    const rowKey = collectionKeyFromSection(sectionId);
    if (rowKey !== null) {
      const row = byKey.get(rowKey);
      if (!row) return null;
      return (
        <ProductRow
          title={row.title}
          subtitle={row.subtitle}
          products={selectCollectionProducts(products, row)}
          maxItems={row.maxItems}
          status={status}
          viewAllHref={row.viewAllHref ?? undefined}
        />
      );
    }
    const id = sectionId as HomeSectionId;
    switch (id) {
      case 'sale-hero':
        return <SaleHero />;
      case 'brand-intro':
        return <BrandIntro />;
      case 'category-strip':
        return <CategoryStrip products={products} status={status} />;
      case 'spotlight-tiles':
        return <SpotlightTiles />;
      case 'trust-strip':
        return <TrustStrip />;
      case 'testimonials':
        return <Testimonials />;
      case 'hero':
        return <HeroShowroom />;
      case 'moods':
        return <MoodArches products={products} status={status} />;
      case 'try-the-look':
        return <TryTheLook products={products} status={status} />;
      case 'pick-a-silk':
        return <PickASilk products={products} status={status} />;
      case 'clothing-rail':
        return <ClothingRail products={products} status={status} />;
      case 'brand-film':
        return <BrandFilm />;
      case 'reels':
        return <ReelCarousel products={products} status={status} />;
      case 'featured':
        return <FeaturedCollection products={products} status={status} />;
      default:
        return null;
    }
  };

  return (
    <ProductOverlayProvider>
      <div className="bg-rt-bg">
        {sections
          .filter((s) => s.visible)
          .map((s) => (
            <React.Fragment key={s.id}>{render(s.id)}</React.Fragment>
          ))}
      </div>
    </ProductOverlayProvider>
  );
}
