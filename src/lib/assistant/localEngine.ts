/**
 * Built-in assistant engine: used when no ANTHROPIC_API_KEY is configured, or
 * when the Claude engine fails. Routes the shopper's message to an intent and
 * answers from the live catalog and store policies. No external calls.
 */
import { formatINR } from '@/lib/currency';
import { whatsappUrl } from '@/lib/storeConfigShared';
import { COLOR_FAMILIES, FABRIC_FAMILIES, OCCASION_FAMILIES } from '@/lib/facets';
import { policyText } from './knowledge';
import { familiesFor, parsePrice, type ProductQuery } from './search';
import { productDetailsTool, resolveProducts, searchProductsTool, type ToolContext } from './tools';
import type { AssistantTurn } from './types';

export const ORDER_NUMBER = /\bDHI-?\d{4}-?[A-Z0-9]{6}\b/i;

const has = (re: RegExp, t: string) => re.test(t);

const INTENTS = {
  human: /\b(human|real person|agent|executive|representative|call me|talk to|speak to|customer care|support team|complain|complaint|manager|not happy|frustrat|angry)\b/i,
  cancel: /\bcancel/i,
  track: /\b(track|tracking|where('?s| is) my|order status|status of my|my order|not (yet )?(received|delivered|arrived)|when will (it|my)|dispatched|shipped yet|awb|courier)\b/i,
  returns: /\b(return|exchange|refund|replace|damaged|damage|defect|torn|wrong (item|colou?r|size|product)|colou?r (fade|bleed)|stain)\b/i,
  paymentIssue: /\b(payment (failed|issue|problem|declined|pending)|money (was )?(debited|deducted)|debited|deducted|charged twice|double charged)\b/i,
  cod: /\b(cod|cash on delivery|pay on delivery)\b/i,
  payment: /\b(upi|gpay|google pay|phonepe|paytm|credit card|debit card|card|netbanking|net banking|emi|payment (method|option)s?|how (can|do) i pay)\b/i,
  shipping: /\b(shipping|delivery|deliver|ship|same[- ]day|how long|how many days|dispatch time|international|abroad|overseas|usa|uk|singapore|dubai|pin ?code|pincode|courier charge)\b/i,
  stitching: /\b(stitch|stitching|tailor|blouse|measur\w*|alteration|fall|pico|maggam)\b/i,
  booking: /\b(video call|video shopping|live video|appointment|book(ing)?|consultation|home trial|try at home|visit|store (address|location|timing|hours)|boutique|showroom|open(ing)? (time|hours)|where are you|address|location)\b/i,
  authenticity: /\b(silk ?mark|pure silk|original|genuine|fake|authentic|real silk|certif)\b/i,
  care: /\b(wash|washing|dry ?clean|care|maintain|store (it|the saree)|iron|starch)\b/i,
  coupon: /\b(coupon|promo|offer|discount|sale|code|deal)\b/i,
  size: /\b(size|sizes|fit|length|measure|xl|xxl|small|medium|large|free size)\b/i,
  gift: /\b(gift|present|for my (mom|mother|wife|sister|daughter|friend)|anniversary|birthday)\b/i,
  greeting: /^\s*(hi+|hello+|hey+|hai|vanakkam|namaste|namaskar|good (morning|afternoon|evening)|yo)\b[\s!.]*$/i,
  thanks: /^\s*(thanks|thank you|thx|ty|ok(ay)?|great|cool|bye|goodbye|nandri)\b[\s!.]*$/i,
  thisProduct: /\b(this|it|that|tell me about|more about|details)\b/i,
  discovery: /\b(saree|sari|silk|cotton|kanchipuram|kanjivaram|banarasi|soft silk|chettinad|organza|georgette|chanderi|lehenga|salwar|kurti|pavadai|jewel|necklace|wedding|bridal|festive|party|office|daily|colou?r|red|green|blue|pink|yellow|gold|maroon|purple|black|white|show|suggest|recommend|looking for|want|need|find|buy|collection|new arrival|best ?seller|trending|cheap|affordable|budget|under|below)\b/i,
};

function chunks(ctx: ToolContext, text: string) {
  ctx.emit({ type: 'text', delta: text });
}

function suggest(ctx: ToolContext, items: string[]) {
  ctx.emit({ type: 'suggestions', items: items.slice(0, 4) });
}

function handoff(ctx: ToolContext, summary: string) {
  ctx.emit({
    type: 'handoff',
    url: whatsappUrl(ctx.settings, `Hi Dhigaa Fashions! ${summary}`),
    label: 'Chat with our team on WhatsApp',
  });
}

/** Facets mentioned in text, for product discovery. */
export function queryFromText(text: string): ProductQuery {
  const q: ProductQuery = { ...parsePrice(text) };
  const fabric = familiesFor(text, FABRIC_FAMILIES).filter((f) => f.match.test(text) || text.toLowerCase().includes(f.id));
  const occasion = familiesFor(text, OCCASION_FAMILIES).filter((f) => f.match.test(text) || /marriage|muhurtham|bride/i.test(text));
  const color = COLOR_FAMILIES.filter((f) => f.match.test(text));
  if (fabric.length === 1) q.fabric = fabric[0].id;
  else if (/kanjivaram|kanjeevaram|kanchi\b/i.test(text)) q.fabric = 'kanchipuram';
  if (occasion.length >= 1) q.occasion = occasion[0].id;
  else if (/marriage|muhurtham|bride/i.test(text)) q.occasion = 'wedding';
  if (color.length >= 1) q.color = color[0].id;
  if (/\b(lehenga)\b/i.test(text)) q.category = 'bridal-wear';
  else if (/\b(salwar|churidar|suit)\b/i.test(text)) q.category = 'salwar-suits';
  else if (/\bkurti/i.test(text)) q.category = 'kurtis';
  else if (/\b(kid|kids|girl|pavadai|child|baby)\b/i.test(text)) q.category = 'kids-pattu-pavadai';
  else if (/\b(jewel|necklace|earring|bangle)/i.test(text)) q.category = 'jewellery-accessories';
  if (/\b(sale|discount|offer)\b/i.test(text)) q.onSale = true;
  if (/\b(cheap|cheapest|affordable|lowest|budget)\b/i.test(text) && q.maxPrice == null) q.sort = 'price_asc';
  if (/\b(new arrival|newest|latest)\b/i.test(text)) q.sort = 'newest';
  if (/\b(best ?seller|popular|trending)\b/i.test(text)) q.sort = 'bestseller';
  // Free text minus the words already used as filters.
  const leftover = text
    .replace(/(under|below|above|over|around|within|less than|more than|upto|up to)\s*(₹|rs\.?|inr)?\s*[\d,.]+\s*(k|lakhs?|lacs?|l)?\b/gi, ' ')
    .replace(/₹|\b(rs\.?|inr)(?=[\s\d.]|$)/gi, ' ');
  q.query = leftover;
  return q;
}

function describeQuery(q: ProductQuery): string {
  const parts: string[] = [];
  if (q.color) parts.push(COLOR_FAMILIES.find((f) => f.id === q.color)?.label.toLowerCase() ?? q.color);
  if (q.fabric) parts.push(FABRIC_FAMILIES.find((f) => f.id === q.fabric)?.label ?? q.fabric);
  if (q.occasion) parts.push(`for ${OCCASION_FAMILIES.find((f) => f.id === q.occasion)?.label.toLowerCase() ?? q.occasion}`);
  if (q.minPrice != null && q.maxPrice != null) parts.push(`between ${formatINR(q.minPrice)} and ${formatINR(q.maxPrice)}`);
  else if (q.maxPrice != null) parts.push(`under ${formatINR(q.maxPrice)}`);
  else if (q.minPrice != null) parts.push(`above ${formatINR(q.minPrice)}`);
  return parts.join(' ');
}

async function discover(ctx: ToolContext, text: string, previous?: string) {
  let q = queryFromText(text);
  // Short follow-ups ("in red", "under 5000", "what about cotton?") refine the previous
  // request; a new request ("show best sellers", "kurtis for office") starts over.
  const refinementLead = /^\s*(and|but|in|under|below|above|over|around|within|for|with|without|only|cheaper|less|more|something|any|maybe|what about|how about|same|also)\b/i;
  const onlyFilters = (q.minPrice != null || q.maxPrice != null || q.color || q.occasion || q.fabric) && !q.category && !q.sort && !q.onSale;
  const isRefinement = text.split(/\s+/).length <= 5 && (refinementLead.test(text) || (onlyFilters && !/\b(show|find|suggest|recommend)\b/i.test(text)));
  if (previous && isRefinement) {
    const prev = queryFromText(previous);
    // A new fabric word replaces the earlier fabric filter.
    if (!q.fabric && /\b(cotton|silk|linen|georgette|chiffon|organza|chanderi|banarasi|crepe|net|velvet|tissue)\b/i.test(text)) delete prev.fabric;
    q = { ...prev, ...Object.fromEntries(Object.entries(q).filter(([, v]) => v != null && v !== '')), query: text };
  }
  const result = await searchProductsTool(ctx, { ...q, limit: 6 });
  if (!result.products.length) {
    chunks(
      ctx,
      `I couldn't find a match for that right now. You can browse everything on [the shop page](/shop), or our stylists can show you pieces live on a [WhatsApp video call](/live-video-shopping).`
    );
    suggest(ctx, ['Show best sellers', 'Wedding silk sarees', 'Sarees under ₹5,000']);
    return;
  }
  const label = describeQuery(q);
  const intro = result.relaxedFilters
    ? `I couldn't find an exact match${label ? ` ${label.startsWith('for') ? '' : 'for '}${label}` : ''}, so here are the closest pieces (I relaxed the ${result.relaxedFilters.join(' and ')} filter):`
    : `Here ${result.products.length === 1 ? 'is a piece' : `are ${result.products.length} pieces`} I'd suggest${label ? ` ${label.startsWith('for') ? '' : 'in '}${label}` : ''}:`;
  const lines = result.products
    .slice(0, 4)
    .map((p) => `- **${p.name}**: ${formatINR(p.price)}${p.fabric ? `, ${p.fabric}` : ''}${p.inStock ? '' : ' (sold out)'}`)
    .join('\n');
  chunks(ctx, `${intro}\n\n${lines}\n\nTap a card to add it to your bag or see more photos.`);
  const cards = await resolveProducts(ctx, result.products.map((p) => p.slug));
  ctx.emit({ type: 'products', products: cards });
  const next = [
    !q.maxPrice ? 'Under ₹5,000' : null,
    !q.occasion ? 'For a wedding' : null,
    !q.color ? 'In red or maroon' : null,
    'Book a video call',
  ].filter(Boolean) as string[];
  suggest(ctx, next);
}

/** "Show similar pieces" on a product page: same category and fabric family, excluding the product itself. */
async function similarTo(ctx: ToolContext, slug: string) {
  const d = await productDetailsTool(ctx, slug);
  if ('error' in d) return false;
  const fabric = familiesFor(d.fabric || '', FABRIC_FAMILIES)[0]?.id;
  // Same category and fabric first, then same category, then anything in stock.
  const attempts = [{ category: d.category, fabric }, { category: d.category }, { inStockOnly: true }];
  let others: { slug: string }[] = [];
  let closeness = 0;
  for (const q of attempts) {
    const result = await searchProductsTool(ctx, { ...q, limit: 8 });
    others = result.products.filter((p) => p.slug !== d.slug).slice(0, 6);
    if (others.length && !result.relaxedFilters) break;
    closeness++;
  }
  if (!others.length) {
    chunks(ctx, `**${d.name}** is the only piece like this right now. Our stylists can show you more options on a [WhatsApp video call](/live-video-shopping).`);
    return true;
  }
  chunks(ctx, closeness === 0 ? `Here are pieces similar to **${d.name}**:` : `Nothing else quite like **${d.name}** right now, but you may like these:`);
  ctx.emit({ type: 'products', products: await resolveProducts(ctx, others.map((p) => p.slug)) });
  suggest(ctx, ['Under ₹5,000', 'Different colour', 'Book a video call']);
  return true;
}

async function aboutThisProduct(ctx: ToolContext, slug: string, text: string) {
  const d = await productDetailsTool(ctx, slug);
  if ('error' in d) return false;
  const bits: string[] = [`**${d.name}** is ${formatINR(d.price)}${d.mrp ? ` (was ${formatINR(d.mrp)})` : ''}.`];
  if (has(/fabric|material|silk|cotton|pure|zari|border|pallu|weave/i, text) || !has(INTENTS.size, text)) {
    const fabric = [d.fabric, d.zari ? `${d.zari} zari` : null, d.border ? `${d.border} border` : null].filter(Boolean).join(', ');
    if (fabric) bits.push(`Fabric and work: ${fabric}.`);
    if (d.pallu) bits.push(`Pallu: ${d.pallu}.`);
  }
  if (d.options?.length) bits.push(`Options: ${d.options.join(', ')}.`);
  bits.push(d.inStock ? (d.onlyFewLeft ? `Only ${d.onlyFewLeft} left in stock.` : 'In stock.') : 'This one is sold out right now.');
  if (d.deliveryEstimate) bits.push(`Delivery: ${d.deliveryEstimate}.`);
  if (has(INTENTS.care, text) && d.care) bits.push(`Care: ${d.care}`);
  if (has(/blouse/i, text)) bits.push(policyText('stitching', ctx.settings));
  if (has(/style|styling|wear (it|with)|pair|jewel|accessor|look/i, text)) {
    bits.push(
      `Styling: our stylists can suggest blouse, jewellery and drape pairings for this piece on a [WhatsApp video call](/live-video-shopping), or explore matching pieces in [Jewellery](/collections/jewellery-accessories).`
    );
  }
  chunks(ctx, bits.join(' '));
  ctx.emit({ type: 'products', products: await resolveProducts(ctx, [d.slug]) });
  suggest(ctx, ['Is it pure silk?', 'Blouse stitching', 'Delivery time', 'Show similar pieces']);
  return true;
}

export async function runLocalEngine(ctx: ToolContext, turns: AssistantTurn[], productSlug?: string | null) {
  const userTurns = turns.filter((t) => t.role === 'user');
  const text = (userTurns[userTurns.length - 1]?.content || '').trim();
  const previous = userTurns.length > 1 ? userTurns[userTurns.length - 2].content : undefined;
  const s = ctx.settings;
  const tamil = /[஀-௿]/.test(text);

  if (tamil && text.length < 40) {
    chunks(ctx, 'வணக்கம்! I am Dhigaa AI, your shopping assistant. I can help you find a saree, track an order, or answer questions about delivery, returns and blouse stitching. What are you looking for today?');
    suggest(ctx, ['Wedding silk sarees', 'Track my order', 'Blouse stitching']);
    return;
  }
  if (has(INTENTS.greeting, text)) {
    chunks(ctx, "Hello! I'm **Dhigaa AI**, your shopping assistant. I can find the right saree for your occasion and budget, track an order, or answer questions about delivery, returns, payments and blouse stitching. How can I help?");
    suggest(ctx, ['Wedding silk sarees', 'Track my order', 'Returns & exchange', 'Under ₹5,000']);
    return;
  }
  if (has(INTENTS.thanks, text)) {
    chunks(ctx, "You're welcome! I'm here whenever you need help. Happy shopping at Dhigaa.");
    suggest(ctx, ['Show new arrivals', 'Track my order']);
    return;
  }
  if (has(INTENTS.human, text)) {
    chunks(ctx, `I'm sorry if something isn't right. Our team in Erode will help you directly on WhatsApp (+${s.whatsapp}) or by phone (${s.phone}), daily 9:30 AM to 9:00 PM. Tap below to message them; your request is included.`);
    handoff(ctx, `I need help with: ${text.slice(0, 200)}`);
    return;
  }

  const orderNumber = text.match(ORDER_NUMBER)?.[0]?.toUpperCase();
  if (has(INTENTS.cancel, text)) {
    chunks(ctx, `To cancel an order, please message our concierge on WhatsApp with your order number. Orders that haven't been dispatched yet can usually be stopped; custom-stitched pieces may already be in work.`);
    handoff(ctx, `I'd like to cancel my order ${orderNumber ?? ''}`.trim());
    return;
  }
  if (orderNumber || has(INTENTS.track, text)) {
    chunks(ctx, `I can check that for you. Enter your order number and the phone number or email you used at checkout, and I'll show the latest status right here.`);
    ctx.emit({ type: 'order_lookup', orderNumber });
    return;
  }
  if (has(INTENTS.paymentIssue, text)) {
    chunks(ctx, `${policyText('payment', s)}\n\nTap below to share the details with our team.`);
    handoff(ctx, `Payment issue: ${text.slice(0, 200)}`);
    return;
  }
  if (has(INTENTS.returns, text)) {
    chunks(
      ctx,
      `Here's how exchanges work:\n\n- **7-day exchange** from the date of delivery.\n- The saree must be unwashed, unpleated and unworn, with the Silk Mark tags intact.\n- Custom-stitched blouses and alterations can't be returned unless there's a manufacturing defect.\n- To start, WhatsApp our concierge (+${s.whatsapp}) with your order number${has(/damage|defect|torn|stain|wrong/i, text) ? ' and a few photos of the issue' : ''}.\n\nFull policy: [Shipping & returns](/shipping-and-returns).`
    );
    handoff(ctx, `I'd like help with a return or exchange${orderNumber ? ` for ${orderNumber}` : ''}.`);
    suggest(ctx, ['Track my order', 'Talk to a human']);
    return;
  }

  if (productSlug && has(/similar|like this|alternative|other (options|colou?rs)/i, text)) {
    if (await similarTo(ctx, productSlug)) return;
  }

  // Questions about the product the shopper is looking at.
  const policyQuestion = [INTENTS.cod, INTENTS.payment, INTENTS.coupon, INTENTS.booking].some((re) => has(re, text));
  if (productSlug && has(INTENTS.thisProduct, text) && !policyQuestion && !has(/similar|other|else|alternative/i, text)) {
    if (await aboutThisProduct(ctx, productSlug, text)) return;
  }

  if (has(INTENTS.cod, text)) {
    chunks(ctx, policyText('cod', s));
    suggest(ctx, ['Shipping charges', 'Payment options', 'Shop sarees']);
    return;
  }
  if (has(INTENTS.stitching, text) && !has(/\b(show|suggest|saree with)\b/i, text)) {
    chunks(ctx, `${policyText('stitching', s)}\n\nStart here: [Custom stitching](/custom-stitching).`);
    suggest(ctx, ['How do I measure?', 'Delivery time', 'Talk to a tailor']);
    return;
  }
  if (has(INTENTS.shipping, text) && !has(/\b(show|suggest|recommend)\b/i, text)) {
    const pin = text.match(/\b(6\d{5})\b/)?.[1];
    let extra = '';
    if (pin) {
      const n = Number(pin);
      extra =
        n >= 638001 && n <= 638115 && s.erodeSameDayEnabled
          ? `\n\nGood news: PIN ${pin} is in Erode, so orders placed before 1:00 PM arrive the same evening.`
          : `\n\nPIN ${pin} gets our insured pan-India courier, usually 3 to 5 business days.`;
    }
    chunks(ctx, policyText('shipping', s).replace('Details: /shipping-and-returns', 'Details: [Shipping & returns](/shipping-and-returns).') + extra);
    suggest(ctx, ['Is COD available?', 'Track my order', 'Shop sarees']);
    return;
  }
  if (has(INTENTS.payment, text)) {
    chunks(ctx, policyText('payment', s));
    suggest(ctx, ['Is COD available?', 'Shipping charges']);
    return;
  }
  if (has(INTENTS.booking, text) && !has(/\b(saree|silk)\b.*\b(show|suggest)\b/i, text)) {
    const topic = has(/address|location|where are you|timing|hours|open/i, text) ? 'contact' : 'bookings';
    chunks(
      ctx,
      policyText(topic, s)
        .replace('/bridal-booking', '[Bridal consultation](/bridal-booking)')
        .replace('/live-video-shopping', '[Video shopping](/live-video-shopping)')
        .replace('/home-trial', '[Home trial](/home-trial)')
        .replace('/visit-store', '[Visit the boutique](/visit-store)')
    );
    suggest(ctx, ['Book a video call', 'Bridal consultation', 'Store address']);
    return;
  }
  if (has(INTENTS.authenticity, text) && !productSlug) {
    chunks(ctx, policyText('authenticity', s));
    suggest(ctx, ['Show Kanchipuram silks', 'Care instructions']);
    return;
  }
  if (has(INTENTS.care, text)) {
    chunks(ctx, policyText('care', s));
    suggest(ctx, ['Is it pure silk?', 'Shop sarees']);
    return;
  }
  if (has(INTENTS.coupon, text) && !has(/\b(saree|silk|show)\b/i, text)) {
    const offers = s.announcements.filter((a) => /code|off|%|free/i.test(a.text)).map((a) => `- ${a.text}`);
    chunks(
      ctx,
      offers.length
        ? `Current offers:\n\n${offers.join('\n')}\n\nApply coupon codes on the checkout page to see your discount.`
        : 'There are no public coupon codes running right now. Sale pieces are marked with a discount on the shop page.'
    );
    suggest(ctx, ['Show sale pieces', 'Shipping charges']);
    return;
  }
  if (has(INTENTS.size, text) && !has(INTENTS.discovery, text)) {
    chunks(ctx, 'Sarees are free size and come with an unstitched blouse piece unless the product page says otherwise. For salwar suits, kurtis and kids\' wear, the available sizes are shown on each product page. If you want a perfect blouse fit, our tailors can stitch it to your measurements.');
    suggest(ctx, ['Blouse stitching', 'Shop salwar suits', 'Talk to a stylist']);
    return;
  }
  if (has(INTENTS.gift, text)) {
    await discover(ctx, `${text} gift`, previous);
    ctx.emit({ type: 'text', delta: '\n\nYou can also try our [Gift finder](/gift-finder).' });
    return;
  }
  if (has(INTENTS.discovery, text) || queryFromText(text).fabric || queryFromText(text).color) {
    await discover(ctx, text, previous);
    return;
  }
  if (productSlug && has(/\?|price|stock|available|fabric|zari|deliver/i, text)) {
    if (await aboutThisProduct(ctx, productSlug, text)) return;
  }

  chunks(
    ctx,
    "I'm Dhigaa AI, the store's shopping assistant. I can help you:\n\n- find a saree or outfit by occasion, colour, fabric or budget\n- track an order\n- answer questions about delivery, COD, returns and exchanges\n- arrange blouse stitching, a video call or a bridal consultation\n\nWhat would you like to do?"
  );
  suggest(ctx, ['Wedding silk sarees', 'Track my order', 'Returns & exchange', 'Talk to a human']);
}
