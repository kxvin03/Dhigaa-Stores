/**
 * Shared types for the Dhigaa AI assistant (browser + server).
 *
 * The /api/assistant route streams newline-delimited JSON events. Both engines
 * (Claude and the built-in fallback) emit the same events, so the widget does
 * not care which one answered.
 */
import type { CatalogProduct } from '@/lib/catalog';

export type AssistantRole = 'user' | 'assistant';

/** What the widget sends: plain text turns only (cards are UI, not conversation). */
export interface AssistantTurn {
  role: AssistantRole;
  content: string;
}

export interface AssistantRequestBody {
  messages: AssistantTurn[];
  page?: { path?: string; productSlug?: string | null };
}

export type AssistantEngine = 'claude' | 'builtin';

export type AssistantEvent =
  | { type: 'text'; delta: string }
  | { type: 'products'; title?: string; products: CatalogProduct[] }
  | { type: 'suggestions'; items: string[] }
  | { type: 'order_lookup'; orderNumber?: string }
  | { type: 'handoff'; url: string; label: string }
  | { type: 'done'; engine: AssistantEngine }
  | { type: 'error'; message: string };

export type Emit = (event: AssistantEvent) => void;

/** Order fields returned by /api/track-order (already free of phone, email and address). */
export interface TrackedOrder {
  orderNumber: string;
  createdAt: string;
  customerFirstName: string;
  city: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  deliveryType: string;
  trackingNumber: string | null;
  courierPartner: string | null;
  estimatedDelivery: string | null;
  totalAmount: number;
  items: { productName: string; variantTitle: string | null; quantity: number; price: number; imageUrl: string | null; addOns: string[] }[];
}

/** Inline markers the agent writes in its reply; the widget turns them into cards and chips. */
export const PRODUCT_TOKEN = /\[\[product:([a-z0-9-]{1,120})\]\]/gi;
export const SUGGEST_TOKEN = /\[\[suggest:([^\]]{1,400})\]\]/i;

/** Removes markers (and a half-streamed one at the end) from text shown to the shopper. */
export function stripMarkers(text: string): string {
  return text
    .replace(/\[\[(product|suggest):[^\]]*\]\]/gi, '')
    .replace(/\[\[[^\]]*$/, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function productSlugsIn(text: string): string[] {
  const slugs: string[] = [];
  const re = new RegExp(PRODUCT_TOKEN.source, 'gi');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const slug = m[1].toLowerCase();
    if (!slugs.includes(slug)) slugs.push(slug);
  }
  return slugs;
}

export function suggestionsIn(text: string): string[] {
  const m = text.match(SUGGEST_TOKEN);
  if (!m) return [];
  return m[1]
    .split('|')
    .map((s) => s.trim())
    .filter((s) => s && s.length <= 60)
    .slice(0, 4);
}

/** Window event other UI fires to open the assistant, optionally with a question. */
export const ASSISTANT_OPEN_EVENT = 'dhigaa:assistant-open';
export type AssistantOpenDetail = { prompt?: string };

export function openAssistant(prompt?: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<AssistantOpenDetail>(ASSISTANT_OPEN_EVENT, { detail: { prompt } }));
}
