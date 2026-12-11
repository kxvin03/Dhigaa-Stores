import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdmin } from '@/lib/adminAuth';
import { ConfigInputError, readStoreConfigFresh, STORE_CONFIG_TAG, updateStoreConfig } from '@/lib/storeConfig';

export const dynamic = 'force-dynamic';

/** Razorpay keys come from environment variables (never stored in the DB); report status only. */
function razorpayStatus() {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const hasSecret = Boolean(process.env.RAZORPAY_KEY_SECRET);
  return {
    configured: Boolean(keyId) && hasSecret,
    mode: keyId.startsWith('rzp_live_') ? 'LIVE' : 'TEST',
    keyIdHint: keyId ? `${keyId.slice(0, 9)}…${keyId.slice(-4)}` : null,
  };
}

export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  const config = await readStoreConfigFresh();
  return NextResponse.json({ ...config, razorpay: razorpayStatus() });
}

/** Body: { settings?: Partial<StoreSettings>, theme?: Partial<StoreTheme> } — only sent keys change. */
export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    if (!body || typeof body !== 'object') throw new ConfigInputError('Invalid request');
    // Staff may edit homepage content in CMS (layout + announcement ticker);
    // every other store setting and the theme are Owner-only.
    const onlyHomeLayout =
      !('theme' in body) &&
      body.settings &&
      typeof body.settings === 'object' &&
      Object.keys(body.settings).every((k) => k === 'homeSections' || k === 'announcements');
    if (!onlyHomeLayout && auth.session.role !== 'OWNER') {
      return NextResponse.json({ error: 'Only the store owner can change store settings and the theme' }, { status: 403 });
    }
    const config = await updateStoreConfig(body);
    // Every storefront page renders from this config via the root layout.
    revalidateTag(STORE_CONFIG_TAG);
    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true, ...config, razorpay: razorpayStatus() });
  } catch (error) {
    if (error instanceof ConfigInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('Error saving store config:', error);
    return NextResponse.json({ error: 'Could not save settings. Please try again.' }, { status: 500 });
  }
}
