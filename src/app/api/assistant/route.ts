import { NextRequest, NextResponse } from 'next/server';
import { getStoreConfig } from '@/lib/storeConfig';
import { rateLimit } from '@/lib/rateLimit';
import { formatINR } from '@/lib/currency';
import { whatsappUrl } from '@/lib/storeConfigShared';
import { ClaudeUnavailable, claudeConfigured, runClaudeAgent } from '@/lib/assistant/claudeAgent';
import { runLocalEngine } from '@/lib/assistant/localEngine';
import { productDetailsTool, resolveProducts, type ToolContext } from '@/lib/assistant/tools';
import {
  productSlugsIn,
  suggestionsIn,
  type AssistantEvent,
  type AssistantTurn,
} from '@/lib/assistant/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_TURNS = 20;
const MAX_CHARS = 2000;

function cleanTurns(value: unknown): AssistantTurn[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(-MAX_TURNS)
    .filter((t) => t && (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string')
    .map((t) => ({ role: t.role, content: String(t.content).slice(0, MAX_CHARS) }));
}

/**
 * Dhigaa AI chat. Streams newline-delimited JSON events (see lib/assistant/types.ts).
 * Uses Claude when ANTHROPIC_API_KEY is set, otherwise (or on failure) the built-in engine.
 */
export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, 'assistant', {
    limit: 20,
    windowSec: 60,
    message: 'You are sending messages very quickly. Please wait a moment and try again.',
  });
  if (limited) return limited;

  const { settings } = await getStoreConfig();
  if (settings.assistantEnabled === false) {
    return NextResponse.json({ error: 'The assistant is turned off' }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const turns = cleanTurns(body?.messages);
  if (!turns.length || turns[turns.length - 1].role !== 'user') {
    return NextResponse.json({ error: 'Send a message from the shopper' }, { status: 400 });
  }
  const productSlug =
    typeof body?.page?.productSlug === 'string' && /^[a-z0-9-]{1,120}$/.test(body.page.productSlug)
      ? (body.page.productSlug as string)
      : null;
  const pagePath = typeof body?.page?.path === 'string' ? body.page.path.slice(0, 200) : '';

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const emit = (event: AssistantEvent) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
        } catch {
          closed = true;
        }
      };
      const ctx: ToolContext = { req, settings, emit, seen: new Map(), couponChecks: 0 };

      try {
        let engine: 'claude' | 'builtin' = 'builtin';
        if (claudeConfigured()) {
          try {
            let pageContext = pagePath ? `The shopper is on ${pagePath}.` : '';
            if (productSlug) {
              const d = await productDetailsTool(ctx, productSlug);
              if (!('error' in d)) {
                pageContext += ` They are viewing "${d.name}" (slug ${d.slug}, ${formatINR(d.price)}, ${d.fabric ?? ''}${d.inStock ? '' : ', sold out'}). "This", "it" or "this saree" means this product.`;
              }
            }
            const text = await runClaudeAgent(ctx, turns, pageContext.trim() || undefined);
            engine = 'claude';
            const products = await resolveProducts(ctx, productSlugsIn(text));
            if (products.length) emit({ type: 'products', products });
            const suggestions = suggestionsIn(text);
            if (suggestions.length) emit({ type: 'suggestions', items: suggestions });
          } catch (err) {
            if (!(err instanceof ClaudeUnavailable)) throw err;
            await runLocalEngine(ctx, turns, productSlug);
          }
        } else {
          await runLocalEngine(ctx, turns, productSlug);
        }
        emit({ type: 'done', engine });
      } catch (error) {
        console.error('Assistant error:', error);
        emit({
          type: 'error',
          message: "Sorry, I couldn't load that just now. Please try again in a moment, or message our team on WhatsApp.",
        });
        emit({
          type: 'handoff',
          url: whatsappUrl(settings, 'Hi Dhigaa Fashions! I need some help with my shopping.'),
          label: 'Chat with our team on WhatsApp',
        });
      } finally {
        closed = true;
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
    },
  });
}
