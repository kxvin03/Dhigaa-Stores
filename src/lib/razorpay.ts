import Razorpay from 'razorpay';
import crypto from 'crypto';

/** Prefix for payment ids made up locally when Razorpay isn't configured (dev only). */
export const SIMULATED_PREFIX = 'sim_';

/**
 * Simulated (no real money) payments are allowed only outside production, and
 * can be switched off in dev with ALLOW_TEST_PAYMENTS=false to exercise the
 * real Razorpay test-mode flow.
 */
export function testPaymentsAllowed(): boolean {
  return process.env.NODE_ENV !== 'production' && process.env.ALLOW_TEST_PAYMENTS !== 'false';
}

let client: Razorpay | null | undefined;

/** The Razorpay API client, or null when RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not set. */
export function getRazorpay(): Razorpay | null {
  if (client !== undefined) return client;
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  client = keyId && keySecret ? new Razorpay({ key_id: keyId, key_secret: keySecret }) : null;
  return client;
}

function safeEqualHex(expected: string, actual: unknown): boolean {
  if (typeof actual !== 'string' || actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: unknown
): boolean {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return safeEqualHex(expected, signature);
}

export function verifyWebhookSignature(payload: string, webhookSignature: unknown): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) return false;
  const expected = crypto.createHmac('sha256', webhookSecret).update(payload).digest('hex');
  return safeEqualHex(expected, webhookSignature);
}
