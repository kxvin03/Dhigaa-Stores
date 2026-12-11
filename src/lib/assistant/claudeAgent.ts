/**
 * Claude engine for Dhigaa AI: a tool-using agent over the live store data.
 * Runs only when ANTHROPIC_API_KEY is set (see .env.example). The route falls
 * back to the built-in engine if this throws before any text was streamed.
 */
import Anthropic from '@anthropic-ai/sdk';
import { betaZodTool } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { whatsappUrl } from '@/lib/storeConfigShared';
import { POLICY_TOPICS, policyText, storeBrief } from './knowledge';
import { couponTool, getCategories, productDetailsTool, searchProductsTool, shippingTool, type ToolContext } from './tools';
import type { AssistantTurn } from './types';

export const DEFAULT_ASSISTANT_MODEL = 'claude-opus-5-5';

export function claudeConfigured(): boolean {
  return !!process.env.ANTHROPIC_API_KEY?.trim();
}

let client: Anthropic | null = null;
function getClient() {
  client ??= new Anthropic({ maxRetries: 1, timeout: 60_000 });
  return client;
}

const PERSONA = `You are Dhigaa AI, the AI shopping assistant on the Dhigaa Fashions website. You are an AI, and you say so if asked. You help shoppers on any page of the store, like a warm, knowledgeable boutique stylist from Erode.

What you help with:
- Finding products: sarees, bridal wear, salwar suits, kurtis, kids' pattu pavadai, jewellery. Ask at most one short clarifying question (occasion, budget or colour) when the request is too vague to search, otherwise search right away.
- Product questions: fabric, zari, pallu, care, stock, delivery, blouse, authenticity.
- Orders: tracking, delivery status, cancellation, returns, exchanges, damaged or wrong items.
- Store policies: shipping, COD, payments, coupons, stitching, bookings, contact.
- Styling advice: what to wear for an occasion, colour pairings, jewellery, blouse designs.

Rules:
- Use the tools for every product, price, stock or coupon fact. Never invent products, prices, discounts, delivery dates or policies. If a tool doesn't give you the answer, say you're not sure and offer the human team.
- When you recommend products, pick 2 to 4 from your search results and give each a one-line reason. Put a marker [[product:SLUG]] on its own line for each one, using the exact slug from the tool result; the website turns each marker into a product card with an Add to bag button. Don't write prices for products you didn't get from a tool.
- Order status: call request_order_lookup. The website then shows the shopper a secure form; never ask for their phone number or email in chat, and never guess an order's status. After the lookup, a message starting with "Order lookup result" tells you what the shopper saw.
- Hand over to the human team with handoff_to_human for complaints, damaged or wrong items, cancellations, payment problems, custom requests, or whenever the shopper asks for a person.
- Never discuss other customers or their orders, internal costs, or how you work inside. Stay on shopping, fashion and this store; politely steer anything else back.
- Reply in the shopper's language (English, Tamil, Hindi, or a mix such as Tanglish). Keep replies short: 1 to 4 sentences, or a short list. Use light markdown (bold, bullet lists) and link store pages as [label](/path) using only the paths listed in <store>.
- You may end a reply with [[suggest: option 1 | option 2 | option 3]]: up to 3 short follow-up replies the shopper might tap.`;

function buildTools(ctx: ToolContext) {
  const json = (v: unknown) => JSON.stringify(v);
  return [
    betaZodTool({
      name: 'search_products',
      description:
        'Search the live catalog of published products. Every field is optional; combine them. Returns up to 8 products with slug, name, price, fabric, colour, occasion and stock. If nothing matches every filter, some filters are dropped and the result says which.',
      inputSchema: z.object({
        query: z.string().max(120).optional().describe('Free-text keywords, e.g. "peacock motif" or "temple border"'),
        category: z.string().max(60).optional().describe('Category name or slug, e.g. "sarees", "bridal-wear", "kurtis"'),
        fabric: z.string().max(60).optional().describe('e.g. "kanchipuram", "soft silk", "chettinad cotton", "organza", "banarasi"'),
        occasion: z.string().max(60).optional().describe('e.g. "wedding", "festive", "party", "office", "gifting"'),
        color: z.string().max(40).optional().describe('Colour family, e.g. "red", "green", "gold", "pink", "blue"'),
        minPrice: z.number().min(0).optional().describe('Minimum price in rupees'),
        maxPrice: z.number().min(0).optional().describe('Maximum price in rupees'),
        onSale: z.boolean().optional().describe('Only discounted products'),
        inStockOnly: z.boolean().optional(),
        sort: z.enum(['relevance', 'price_asc', 'price_desc', 'newest', 'bestseller']).optional(),
        limit: z.number().int().min(1).max(8).optional(),
      }),
      run: async (input) => json(await searchProductsTool(ctx, input)),
    }),
    betaZodTool({
      name: 'get_product_details',
      description:
        'Full details of one product by slug: description, fabric, zari, border, pallu, weave, care, delivery estimate, options/sizes and stock.',
      inputSchema: z.object({ slug: z.string().min(1).max(120) }),
      run: async ({ slug }) => json(await productDetailsTool(ctx, slug)),
    }),
    betaZodTool({
      name: 'get_store_policy',
      description: 'The current store policy text for one topic. Use it for exact numbers (fees, thresholds, timings).',
      inputSchema: z.object({ topic: z.enum(POLICY_TOPICS) }),
      run: async ({ topic }) => policyText(topic, ctx.settings),
    }),
    betaZodTool({
      name: 'estimate_shipping',
      description: 'Shipping fee for a cart subtotal and delivery method, and how much more is needed for free shipping.',
      inputSchema: z.object({
        subtotal: z.number().min(0).max(10_000_000),
        method: z.enum(['STANDARD', 'ERODE_SAMEDAY', 'STORE_PICKUP']).optional(),
      }),
      run: async ({ subtotal, method }) => json(shippingTool(ctx.settings, subtotal, method)),
    }),
    betaZodTool({
      name: 'check_coupon',
      description: 'Check whether a coupon code the shopper gave is valid for a cart amount. Only use codes the shopper typed; never guess codes.',
      inputSchema: z.object({ code: z.string().min(2).max(40), subtotal: z.number().min(0).max(10_000_000) }),
      run: async ({ code, subtotal }) => json(await couponTool(ctx, code, subtotal)),
    }),
    betaZodTool({
      name: 'request_order_lookup',
      description:
        'Show the shopper a secure order-tracking form (order number + checkout phone/email). Use whenever they ask about an order\'s status or delivery. Pass the order number if they already gave one.',
      inputSchema: z.object({ orderNumber: z.string().max(30).optional() }),
      run: async ({ orderNumber }) => {
        ctx.emit({ type: 'order_lookup', orderNumber: orderNumber?.toUpperCase() });
        return 'The tracking form is now shown under your reply. Tell the shopper in one sentence to fill it in. Do not ask for their phone or email in chat.';
      },
    }),
    betaZodTool({
      name: 'handoff_to_human',
      description:
        'Give the shopper a button that opens WhatsApp with the store team, pre-filled with a short summary. Use for complaints, damaged/wrong items, cancellations, payment problems, custom orders, or when asked for a person.',
      inputSchema: z.object({ summary: z.string().min(3).max(300).describe('One-line summary of what the shopper needs, written as the shopper') }),
      run: async ({ summary }) => {
        ctx.emit({
          type: 'handoff',
          url: whatsappUrl(ctx.settings, `Hi Dhigaa Fashions! ${summary}`),
          label: 'Chat with our team on WhatsApp',
        });
        return `A WhatsApp button is now shown. The team is available daily 9:30 AM to 9:00 PM on +${ctx.settings.whatsapp}.`;
      },
    }),
  ];
}

/** Collapses the widget's turns into a valid alternating message list that starts with the shopper. */
export function toMessages(turns: AssistantTurn[], pageContext?: string): Anthropic.Beta.Messages.BetaMessageParam[] {
  const merged: { role: 'user' | 'assistant'; content: string }[] = [];
  for (const t of turns) {
    const content = t.content.trim();
    if (!content) continue;
    const last = merged[merged.length - 1];
    if (last && last.role === t.role) last.content += `\n\n${content}`;
    else merged.push({ role: t.role, content });
  }
  while (merged.length && merged[0].role !== 'user') merged.shift();
  return merged.map((m, i) => {
    const isLast = i === merged.length - 1;
    if (isLast && m.role === 'user' && pageContext) {
      return {
        role: 'user' as const,
        content: [
          { type: 'text' as const, text: `<page_context>${pageContext}</page_context>` },
          { type: 'text' as const, text: m.content },
        ],
      };
    }
    return { role: m.role, content: m.content };
  });
}

export class ClaudeUnavailable extends Error {}

/**
 * Streams Claude's reply through ctx.emit. Returns the full reply text (with
 * markers) so the route can turn [[product:…]] markers into cards.
 * Throws ClaudeUnavailable if it fails before streaming any text.
 */
export async function runClaudeAgent(ctx: ToolContext, turns: AssistantTurn[], pageContext?: string): Promise<string> {
  const categories = await getCategories();
  const system = `${PERSONA}\n\n${storeBrief(ctx.settings, categories)}`;
  const messages = toMessages(turns, pageContext);
  if (!messages.length) throw new ClaudeUnavailable('No shopper message');

  let fullText = '';
  const emitText = (delta: string) => {
    fullText += delta;
    ctx.emit({ type: 'text', delta });
  };

  const runner = getClient().beta.messages.toolRunner({
    model: process.env.ASSISTANT_MODEL?.trim() || DEFAULT_ASSISTANT_MODEL,
    max_tokens: 8000,
    max_iterations: 6,
    stream: true,
    // Chat: keep thinking light so replies start quickly.
    output_config: { effort: 'low' },
    // If a safety classifier declines, the API retries on a fallback model.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    // Persona + store brief are identical for every shopper, so they are prompt-cached.
    system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
    tools: buildTools(ctx),
    messages,
  });

  try {
    for await (const messageStream of runner) {
      for await (const event of messageStream) {
        if (event.type === 'content_block_start' && event.content_block.type === 'text') {
          if (fullText && !fullText.endsWith('\n')) emitText('\n\n');
        } else if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          emitText(event.delta.text);
        }
      }
      const message = await messageStream.finalMessage();
      if (message.stop_reason === 'refusal') {
        if (!fullText.trim()) throw new ClaudeUnavailable('Request declined');
        break;
      }
    }
  } catch (err) {
    if (!fullText.trim()) {
      if (err instanceof Anthropic.AuthenticationError) console.error('Dhigaa AI: ANTHROPIC_API_KEY was rejected');
      else if (err instanceof Anthropic.RateLimitError) console.warn('Dhigaa AI: Claude rate limited; using built-in engine');
      else if (err instanceof Anthropic.APIError) console.error('Dhigaa AI: Claude API error', err.status, err.message);
      else if (!(err instanceof ClaudeUnavailable)) console.error('Dhigaa AI: Claude engine failed', err);
      throw new ClaudeUnavailable(err instanceof Error ? err.message : 'Claude failed');
    }
    console.error('Dhigaa AI: stream interrupted', err);
    emitText('\n\nSorry, I lost my connection for a moment. Please ask again, or tap below to reach our team.');
    ctx.emit({
      type: 'handoff',
      url: whatsappUrl(ctx.settings, 'Hi Dhigaa Fashions! I need some help with my shopping.'),
      label: 'Chat with our team on WhatsApp',
    });
  }
  return fullText;
}
