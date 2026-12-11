'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  Heart,
  Sparkles,
  Truck,
  RotateCcw,
  MessageCircle,
  Check,
  ChevronRight,
  ChevronDown,
  Minus,
  Plus,
  BadgePercent,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useStoreConfig, useStoreSettings } from '@/context/StoreConfigContext';
import { formatINR } from '@/lib/currency';
import { getEstimatedDeliveryByPincode, cn } from '@/lib/utils';
import { type CatalogProduct, type CatalogVariant, normalizeProduct, priceFor, productDetailRows, variantLabel } from '@/lib/catalog';
import { whatsappUrl } from '@/lib/storeConfigShared';
import { openAssistant } from '@/lib/assistant/types';
import { ADD_ONS } from '@/lib/addOns';
import { fetchCatalog } from '@/hooks/useCatalog';
import { offer } from '@/data/storefront';
import PriceBlock from '@/components/storefront/PriceBlock';
import ProductRow from '@/components/home/retail/ProductRow';

// three.js is large: only download it when a shopper opens the 3D view.
const ProductViewer3D = dynamic(() => import('@/components/3d/ProductViewer3D'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-xs text-rt-text">Loading 3D view…</div>
  ),
});

type AddOn = (typeof ADD_ONS)[number];

const RECENT_KEY = 'dhigaa_recently_viewed';
const RECENT_MAX = 8;

/** Remembers this product in "Recently viewed" and returns the earlier slugs (newest first). */
function useRecentlyViewed(slug: string) {
  const [slugs, setSlugs] = useState<string[]>([]);
  useEffect(() => {
    let prev: string[] = [];
    try {
      const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      if (Array.isArray(raw)) prev = raw.filter((s) => typeof s === 'string');
    } catch {
      /* ignore bad data */
    }
    const others = prev.filter((s) => s !== slug);
    setSlugs(others);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify([slug, ...others].slice(0, RECENT_MAX)));
    } catch {
      /* storage full or blocked */
    }
  }, [slug]);
  return slugs;
}

export default function ProductPageClient({ initialProduct }: { initialProduct: any }) {
  const storeSettings = useStoreSettings();
  // Admin → Theme → 360° 3D Drape Viewer
  const show3D = useStoreConfig().theme.enable3D;
  const router = useRouter();
  const { addItem } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  // Loaded on the server (page.tsx) so the page HTML, title and structured
  // data are complete for search engines and the first paint.
  const product: CatalogProduct = useMemo(() => normalizeProduct(initialProduct), [initialProduct]);

  const [imageIndex, setImageIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'PHOTO' | '3D'>('PHOTO');
  const [variant, setVariant] = useState<CatalogVariant | null>(() => product.variants[0] ?? null);
  const [selectedAddOns, setSelectedAddOns] = useState<AddOn[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [pincode, setPincode] = useState('');
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const recentSlugs = useRecentlyViewed(product.slug);

  useEffect(() => {
    fetchCatalog()
      .then(setCatalog)
      .catch(() => setCatalog([]));
  }, []);

  const deliveryInfo = pincode.length === 6 ? getEstimatedDeliveryByPincode(pincode) : null;
  const inWish = isInWishlist(product.id);
  const soldOut = product.stock <= 0;
  const unitPrice = priceFor(product, variant);
  const compareAt = product.compareAtPrice != null ? product.compareAtPrice + (variant?.priceDelta || 0) : null;
  const addOnsTotal = selectedAddOns.reduce((sum, a) => sum + a.price, 0);
  const image = product.images[imageIndex] ?? product.images[0];

  const related = useMemo(
    () => catalog.filter((p) => p.category.slug === product.category.slug && p.id !== product.id),
    [catalog, product]
  );
  const recent = useMemo(
    () => recentSlugs.map((s) => catalog.find((p) => p.slug === s)).filter(Boolean) as CatalogProduct[],
    [catalog, recentSlugs]
  );

  const toggleAddOn = (addon: AddOn) =>
    setSelectedAddOns((cur) => (cur.some((a) => a.code === addon.code) ? cur.filter((a) => a.code !== addon.code) : [...cur, addon]));

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: unitPrice,
      imageUrl: product.image,
      fabric: product.fabric,
      variantId: variant?.id || null,
      variantTitle: variant?.size || null,
      size: variant?.size || null,
      quantity,
      stock: product.stock || 10,
      selectedAddOns,
    });
  };

  const handleBuyNow = () => {
    handleAddToCart();
    router.push('/checkout');
  };

  const whatsappMessage =
    `Vanakkam Dhigaa Fashions! I am enquiring about *${product.name}* (SKU: ${product.sku}, Price: ${formatINR(unitPrice)}).\n` +
    `Can you send a video and confirm availability?`;

  const details: [string, string][] = [...productDetailRows(product), ...(product.sku ? [['SKU', product.sku] as [string, string]] : [])];

  const toggleWish = () =>
    toggleWishlist({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      imageUrl: product.image,
      category: product.category.name,
    });

  return (
    <div className="bg-white dark:bg-rt-bg">
      <div className="retail-container py-6 sm:py-8">
        <nav aria-label="Breadcrumb" className="text-xs text-rt-text/60">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/" className="hover:text-rt-muted">Home</Link></li>
            <li aria-hidden><ChevronRight className="h-3 w-3" /></li>
            <li>
              <Link href={`/collections/${product.category.slug}`} className="hover:text-rt-muted">
                {product.category.name}
              </Link>
            </li>
            <li aria-hidden><ChevronRight className="h-3 w-3" /></li>
            <li aria-current="page" className="max-w-[60vw] truncate text-rt-text">{product.name}</li>
          </ol>
        </nav>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
          {/* ---------- Gallery ---------- */}
          <div>
            {viewMode === '3D' && show3D ? (
              <div className="aspect-[3/4] bg-rt-soft">
                <ProductViewer3D
                  productName={product.name}
                  primaryColor={product.colorHex || '#8B1E2E'}
                  zariType={product.zariType || 'Pure Gold Tested Zari'}
                />
              </div>
            ) : (
              <>
                {/* Desktop: thumbnails beside a zoomable main image */}
                <div className="hidden gap-4 lg:grid lg:grid-cols-[76px_1fr]">
                  <ul className="flex flex-col gap-3">
                    {product.images.map((img, i) => (
                      <li key={img.url + i}>
                        <button
                          type="button"
                          onClick={() => setImageIndex(i)}
                          aria-label={`Show image ${i + 1}`}
                          aria-pressed={i === imageIndex}
                          className={cn('relative block aspect-[3/4] w-full border', i === imageIndex ? 'border-rt-text' : 'border-transparent opacity-70 hover:opacity-100')}
                        >
                          <Image src={img.url} alt="" fill sizes="76px" className="object-cover" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div
                    className="relative aspect-[3/4] cursor-zoom-in overflow-hidden bg-rt-soft"
                    onMouseMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
                    }}
                    onMouseLeave={() => setZoom(null)}
                  >
                    <Image
                      src={image.url}
                      alt={image.alt}
                      fill
                      priority
                      sizes="(max-width: 1400px) 50vw, 700px"
                      className="object-cover object-top transition-transform duration-200"
                      style={zoom ? { transform: 'scale(1.8)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
                    />
                  </div>
                </div>

                {/* Mobile: swipeable strip */}
                <div className="lg:hidden">
                  <ul
                    className="-mx-4 flex snap-x snap-mandatory overflow-x-auto no-scrollbar sm:mx-0"
                    onScroll={(e) => {
                      const el = e.currentTarget;
                      setImageIndex(Math.round(el.scrollLeft / el.clientWidth));
                    }}
                    aria-label="Product images"
                  >
                    {product.images.map((img, i) => (
                      <li key={img.url + i} className="relative aspect-[3/4] w-full shrink-0 snap-center bg-rt-soft">
                        <Image src={img.url} alt={img.alt} fill priority={i === 0} sizes="100vw" className="object-cover object-top" />
                      </li>
                    ))}
                  </ul>
                  {product.images.length > 1 && (
                    <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
                      {product.images.map((_, i) => (
                        <span key={i} className={cn('h-1.5 rounded-full transition-all', i === imageIndex ? 'w-5 bg-rt-text' : 'w-1.5 bg-rt-text/25')} />
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {show3D && (
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode('PHOTO')}
                  aria-pressed={viewMode === 'PHOTO'}
                  className={cn('px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] border', viewMode === 'PHOTO' ? 'border-rt-btn bg-rt-btn text-rt-btn-text' : 'border-line text-rt-text')}
                >
                  Photos
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('3D')}
                  aria-pressed={viewMode === '3D'}
                  className={cn('flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] border', viewMode === '3D' ? 'border-rt-btn bg-rt-btn text-rt-btn-text' : 'border-line text-rt-text')}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  3D drape view
                </button>
              </div>
            )}
          </div>

          {/* ---------- Buy box ---------- */}
          <div className="space-y-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-rt-text/60">{product.category.name}</p>
              <div className="mt-2 flex items-start justify-between gap-4">
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold leading-snug text-rt-text">{product.name}</h1>
                <button
                  type="button"
                  onClick={toggleWish}
                  aria-label={inWish ? 'Remove from wishlist' : 'Add to wishlist'}
                  aria-pressed={inWish}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-rt-text hover:text-rt-muted"
                >
                  <Heart className={cn('h-5 w-5', inWish && 'fill-rt-text')} />
                </button>
              </div>
              {product.sku && <p className="mt-1 text-xs text-rt-text/50">SKU: {product.sku}</p>}
            </div>

            <div>
              <PriceBlock price={unitPrice} compareAtPrice={compareAt} size="lg" />
              <p className="mt-1 text-xs text-rt-text/60">
                Tax included.{' '}
                <Link href="/shipping-and-returns" className="underline underline-offset-2 hover:text-rt-muted">
                  Shipping
                </Link>{' '}
                calculated at checkout.
              </p>
            </div>

            <div className="flex gap-3 border border-dashed border-line bg-rt-soft p-4">
              <BadgePercent className="h-5 w-5 shrink-0 text-rt-save" aria-hidden />
              <div className="text-sm">
                <p className="font-semibold text-rt-text">{offer.title}</p>
                <p className="mt-0.5 text-rt-text/70">{offer.text}</p>
              </div>
            </div>

            {product.variants.length > 0 && (
              <fieldset>
                <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-rt-text">
                  {product.variants.some((v) => v.size) ? 'Option' : 'Variant'}:{' '}
                  <span className="font-normal normal-case tracking-normal">{variant ? variantLabel(variant) : ''}</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVariant(v)}
                      aria-pressed={variant?.id === v.id}
                      className={cn(
                        'border px-4 py-2.5 text-xs transition-colors',
                        variant?.id === v.id ? 'border-rt-btn bg-rt-btn text-rt-btn-text' : 'border-line text-rt-text hover:border-rt-text'
                      )}
                    >
                      {variantLabel(v)}
                      {v.priceDelta > 0 && <span className="ml-1 opacity-70">+{formatINR(v.priceDelta)}</span>}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            <fieldset>
              <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-rt-text">
                Add-ons <span className="font-normal normal-case tracking-normal text-rt-text/50">(optional)</span>
              </legend>
              <ul className="divide-y divide-line border border-line">
                {ADD_ONS.map((addon) => {
                  const on = selectedAddOns.some((a) => a.code === addon.code);
                  return (
                    <li key={addon.code}>
                      <label className="flex cursor-pointer items-start gap-3 p-3 text-sm">
                        <input type="checkbox" checked={on} onChange={() => toggleAddOn(addon)} className="mt-0.5 h-4 w-4 accent-black" />
                        <span className="flex-1">
                          <span className="block font-medium text-rt-text">{addon.name}</span>
                          <span className="block text-xs text-rt-text/60">{addon.desc}</span>
                        </span>
                        <span className="shrink-0 text-sm text-rt-text">+{formatINR(addon.price)}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>

            <div className="space-y-3">
              <div className="flex items-stretch gap-3">
                <div className="flex items-center border border-line">
                  <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="grid h-12 w-11 place-items-center text-rt-text" aria-label="Decrease quantity">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm text-rt-text" aria-live="polite">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock || 10, q + 1))}
                    className="grid h-12 w-11 place-items-center text-rt-text"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button type="button" onClick={handleAddToCart} disabled={soldOut} className="btn-outline flex-1">
                  {soldOut ? 'Sold out' : 'Add to cart'}
                </button>
              </div>
              {!soldOut && (
                <button type="button" onClick={handleBuyNow} className="btn-solid w-full !py-4">
                  Buy it now · {formatINR((unitPrice + addOnsTotal) * quantity)}
                </button>
              )}
              <button
                type="button"
                onClick={() => openAssistant(`Tell me about ${product.name}: fabric, zari, delivery and how to style it`)}
                className="group w-full flex items-center justify-center gap-2 py-3 border border-secondary/60 bg-gradient-to-r from-[#2B211C] to-[#6B1527] text-cream text-xs font-semibold uppercase tracking-[0.14em] hover:brightness-110 transition"
              >
                <Sparkles className="h-4 w-4 text-[#E7C980] group-hover:rotate-12 transition-transform" aria-hidden />
                Ask Dhigaa AI about this piece
              </button>
              <a
                href={whatsappUrl(storeSettings, whatsappMessage)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-rt-text hover:underline"
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                Ask about this on WhatsApp
              </a>
              {!soldOut && product.stock <= 3 && (
                <p className="text-center text-xs font-medium text-rt-save">Only {product.stock} left in stock</p>
              )}
            </div>

            {/* Delivery check */}
            <div className="border border-line p-4">
              <label htmlFor="pincode" className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-rt-text">
                <Truck className="h-4 w-4 text-rt-text" aria-hidden />
                Check delivery
              </label>
              <input
                id="pincode"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit PIN code"
                className="mt-3 w-full border border-line bg-transparent px-3 py-2.5 text-sm text-rt-text focus:border-rt-text focus:outline-none"
              />
              {deliveryInfo && (
                <p className="mt-3 flex items-start gap-2 text-xs" aria-live="polite">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rt-text" aria-hidden />
                  <span>
                    <span className="block font-semibold text-rt-text">{deliveryInfo.badge}</span>
                    <span className="text-rt-text/70">Estimated: {deliveryInfo.estimate}</span>
                  </span>
                </p>
              )}
            </div>

            {/* Accordions */}
            <div className="divide-y divide-line border-y border-line">
              <Accordion title="Description" defaultOpen>
                <p className="whitespace-pre-line">{product.description}</p>
                <p className="mt-3 text-xs text-rt-text/55">
                  Handloom pieces vary slightly, and colours may look 5–10% different on screen.
                </p>
              </Accordion>
              {details.length > 0 && (
                <Accordion title="Product details">
                  <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
                    {details.map(([k, v]) => (
                      <React.Fragment key={k}>
                        <dt className="font-semibold text-rt-text">{k}</dt>
                        <dd>{v}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                </Accordion>
              )}
              <Accordion title="Care">
                <ul className="list-disc space-y-1 pl-5">
                  <li>Dry clean only for silk and zari pieces.</li>
                  <li>Store folded in a muslin cloth, away from direct sunlight and moisture.</li>
                  <li>Refold every few months so the zari doesn’t crease along the same lines.</li>
                </ul>
              </Accordion>
              <Accordion title="Shipping & returns">
                <p className="flex items-start gap-2">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-rt-text" aria-hidden />
                  Free shipping on orders above {formatINR(storeSettings.freeShippingThreshold)}. Delivery across India usually takes 3–5 business days.
                </p>
                <p className="mt-2 flex items-start gap-2">
                  <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-rt-text" aria-hidden />
                  7-day exchange from the date of delivery. Custom-stitched pieces can’t be returned unless faulty.
                </p>
                <Link href="/shipping-and-returns" className="mt-3 inline-block text-xs font-semibold underline underline-offset-2 hover:text-rt-muted">
                  Read the full policy
                </Link>
              </Accordion>
            </div>
          </div>
        </div>
      </div>

      <ProductRow title="You may also like" products={related} viewAllHref={`/collections/${product.category.slug}`} />
      <ProductRow title="Recently viewed" products={recent} />
    </div>
  );
}

function Accordion({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.16em] text-rt-text [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="pb-5 text-sm leading-relaxed text-rt-text/75">{children}</div>
    </details>
  );
}
