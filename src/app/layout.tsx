import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { StoreConfigProvider } from '@/context/StoreConfigContext';
import { getStoreConfig } from '@/lib/storeConfig';
import { themeCssText, whatsappUrl } from '@/lib/storeConfigShared';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';
import Header from '@/components/storefront/Header';
import Footer from '@/components/storefront/Footer';
import CartDrawer from '@/components/storefront/CartDrawer';
import WhatsAppFloatingButton from '@/components/storefront/WhatsAppFloatingButton';

import DhigaaAssistant from '@/components/storefront/assistant/DhigaaAssistant';
import JsonLd from '@/components/seo/JsonLd';
import { SITE_NAME, SITE_URL } from '@/lib/seo';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Dhigaa Fashions — Luxury Kanchipuram Silk Sarees in Erode',
    template: '%s | Dhigaa Fashions',
  },
  description:
    'Handwoven pure Kanchipuram silk sarees, Chettinad cottons, bridal trousseau and custom blouse stitching from our boutique in Erode, Tamil Nadu. Delivered across India.',
  keywords: [
    'Dhigaa Fashions',
    'Kanchipuram silk sarees in Erode',
    'boutique in Erode',
    'Chettinad cotton sarees',
    'South Indian bridal wear',
    'Tamil Nadu handloom sarees',
    'custom blouse stitching Erode',
    'pattu pavadai',
  ],
  applicationName: SITE_NAME,
  authors: [{ name: 'Dhigaa Fashions Atelier' }],
  manifest: '/manifest.json',
  openGraph: {
    title: 'Dhigaa Fashions — Where Grace Meets Grandeur',
    description:
      'Where every thread has a story. Pure Kanchipuram silk and Chettinad cotton handlooms from Erode, Tamil Nadu.',
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dhigaa Fashions — Where Grace Meets Grandeur',
    description: 'Pure Kanchipuram silk and Chettinad cotton handlooms from Erode, Tamil Nadu.',
  },
  formatDetection: { telephone: true, email: true, address: true },
};

export const viewport: Viewport = {
  themeColor: '#2B211C',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Loaded per request so edits in Admin → Settings / Theme / CMS show up immediately.
  const storeConfig = await getStoreConfig();
  const { settings } = storeConfig;

  const localBusinessSchema = {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    '@id': `${SITE_URL}/#store`,
    name: settings.storeName,
    description:
      'Luxury Indian boutique offering handcrafted Kanchipuram silks, Chettinad cottons, bridal wear and bespoke tailoring.',
    telephone: settings.phone,
    email: settings.email,
    url: SITE_URL,
    logo: `${SITE_URL}/assets/logo.png`,
    image: `${SITE_URL}/assets/logo.png`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.address,
      addressLocality: 'Erode',
      addressRegion: 'Tamil Nadu',
      addressCountry: 'IN',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 11.341,
      longitude: 77.7172,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: '09:30',
        closes: '21:00',
      },
    ],
    priceRange: '₹₹₹',
    sameAs: [
      'https://www.instagram.com/dhigaa_fashions/',
      whatsappUrl(settings),
    ],
  };

  return (
    <html lang="en" data-type="product" data-radius="soft" data-buttons="pill" data-motion="hover" suppressHydrationWarning>
      <head>
        <style id="store-theme" dangerouslySetInnerHTML={{ __html: themeCssText(storeConfig.theme) }} />
        <JsonLd data={localBusinessSchema} />
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: settings.storeName,
            url: SITE_URL,
            potentialAction: {
              '@type': 'SearchAction',
              target: `${SITE_URL}/shop?search={search_term_string}`,
              'query-input': 'required name=search_term_string',
            },
          }}
        />
      </head>
      <body className="bg-rt-bg text-rt-text min-h-screen flex flex-col font-sans transition-colors duration-300">
        <StoreConfigProvider config={storeConfig}>
        <ThemeProvider initialTheme={storeConfig.theme}>
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                {/* CustomCursor removed for the retail storefront; the component is kept in components/storefront. */}
                <Header />
                <main className="flex-1">{children}</main>
                <Footer />
                <CartDrawer />
                <WhatsAppFloatingButton />
                <DhigaaAssistant />
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </ThemeProvider>
        </StoreConfigProvider>
        {GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
            <Script id="ga4" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(GA_ID)});`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
