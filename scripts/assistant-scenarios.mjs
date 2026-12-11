/**
 * Scenario checks for the Dhigaa AI assistant, run against a live server:
 *   npm run dev            (in another terminal)
 *   node scripts/assistant-scenarios.mjs [baseUrl]
 *
 * Each scenario sends a conversation to /api/assistant and checks the streamed
 * events. Runs against whichever engine the server uses (built-in without
 * ANTHROPIC_API_KEY, Claude with it). Spaced out to stay under the route's rate limit.
 */
const BASE = process.argv[2] || 'http://localhost:8003';
const GAP_MS = 3200;

async function ask(messages, page = {}) {
  const res = await fetch(`${BASE}/api/assistant`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, page }),
  });
  if (!res.ok) return { status: res.status, text: '', products: [], events: [] };
  const raw = await res.text();
  const events = raw.split('\n').filter(Boolean).map((l) => JSON.parse(l));
  return {
    status: res.status,
    events,
    text: events.filter((e) => e.type === 'text').map((e) => e.delta).join(''),
    products: events.filter((e) => e.type === 'products').flatMap((e) => e.products),
    suggestions: events.find((e) => e.type === 'suggestions')?.items ?? [],
    orderLookup: events.find((e) => e.type === 'order_lookup'),
    handoff: events.find((e) => e.type === 'handoff'),
    engine: events.find((e) => e.type === 'done')?.engine,
    error: events.find((e) => e.type === 'error'),
  };
}

const u = (content) => ({ role: 'user', content });
const a = (content) => ({ role: 'assistant', content });

async function main() {
  const sample = await fetch(`${BASE}/api/products?limit=50`).then((r) => r.json());
  const list = Array.isArray(sample) ? sample : sample.products ?? sample.items ?? [];
  const pdp = list.find((p) => /silk/i.test(p.fabric || '')) ?? list[0];
  if (!pdp) throw new Error('No products returned by /api/products');

  const scenarios = [
    ['greeting', [u('hi')], {}, (r) => /Dhigaa AI/.test(r.text) && r.suggestions.length > 0],
    ['red kanchipuram wedding', [u('Show me red kanchipuram silk sarees for a wedding')], {}, (r) => r.products.length > 0],
    ['cotton under 3000', [u('cotton sarees for office under 3000')], {}, (r) => r.products.length > 0 && (/relax/.test(r.text) || r.products.every((p) => p.price <= 3000))],
    ['track with number', [u('Where is my order DHI-2026-AB12CD?')], {}, (r) => r.orderLookup?.orderNumber === 'DHI-2026-AB12CD'],
    ['track without number', [u('track my order')], {}, (r) => !!r.orderLookup],
    ['damaged return', [u('I received a damaged saree and want to return it')], {}, (r) => !!r.handoff && /7-day|7 day|exchange/i.test(r.text)],
    ['cod', [u('Is COD available?')], {}, (r) => /cash on delivery/i.test(r.text)],
    ['stitching price', [u('how much is blouse stitching')], {}, (r) => /999/.test(r.text)],
    ['same-day pin', [u('do you deliver same day to 638011')], {}, (r) => /same (evening|day)/i.test(r.text)],
    ['other pin', [u('can you deliver to 560001?')], {}, (r) => /3 (to|-) 5|business days/i.test(r.text)],
    ['payment issue', [u('payment failed but money got debited')], {}, (r) => !!r.handoff],
    ['video call', [u('can I book a video call to see sarees')], {}, (r) => /video/i.test(r.text)],
    ['silk mark', [u('are your sarees silk mark certified?')], {}, (r) => /silk mark/i.test(r.text)],
    ['care', [u('how to wash a silk saree')], {}, (r) => /dry clean/i.test(r.text)],
    ['coupons', [u('any coupon codes?')], {}, (r) => /code|offer/i.test(r.text)],
    ['human', [u('I want to talk to a human')], {}, (r) => !!r.handoff],
    ['cancel', [u('please cancel my order')], {}, (r) => !!r.handoff],
    ['tamil', [u('வணக்கம்')], {}, (r) => r.text.length > 20],
    ['gift', [u('gift for my mother, a silk saree')], {}, (r) => r.products.length > 0],
    ['off-topic', [u('what is the capital of France')], {}, (r) => r.products.length === 0 && r.text.length > 20],
    ['kids', [u('kids pattu pavadai')], {}, (r) => (r.products.length > 0 && r.products.every((p) => p.category.slug === 'kids-pattu-pavadai')) || (r.products.length === 0 && /\/shop/.test(r.text))],
    ['best sellers', [u('show best sellers')], {}, (r) => r.products.length > 0],
    ['follow-up budget', [u('wedding silk sarees'), a('Here are some wedding silks.'), u('under 20000')], {}, (r) => r.products.length > 0 && (/relax/.test(r.text) || r.products.every((p) => p.price <= 20000))],
    ['new request resets', [u('red kanchipuram silk for wedding'), a('Here you go.'), u('show best sellers')], {}, (r) => r.products.length > 0 && !/wedding|kanchipuram/i.test(r.text.split('\n')[0])],
    ['pdp style question', [u('Tell me about this saree: fabric, zari, delivery and how to style it')], { path: `/products/${pdp.slug}`, productSlug: pdp.slug }, (r) => r.products.length === 1 && /styl/i.test(r.text)],
    ['pdp cod question', [u('Is COD available for it?')], { path: `/products/${pdp.slug}`, productSlug: pdp.slug }, (r) => /cash on delivery/i.test(r.text)],
    ['pdp this', [u('is this pure silk?')], { path: `/products/${pdp.slug}`, productSlug: pdp.slug }, (r) => r.products.length === 1 && r.products[0].slug === pdp.slug],
    ['pdp similar', [u('show similar pieces')], { path: `/products/${pdp.slug}`, productSlug: pdp.slug }, (r) => r.products.every((p) => p.slug !== pdp.slug) && r.text.length > 20],
    ['salwar', [u('salwar suits for a party')], {}, (r) => (r.products.length > 0 && r.products.every((p) => p.category.slug === 'salwar-suits')) || (r.products.length === 0 && /\/shop/.test(r.text))],
    ['bad request', [a('hello')], {}, (r) => r.status === 400],
  ];

  let pass = 0;
  for (const [name, messages, page, check] of scenarios) {
    const r = await ask(messages, page);
    const ok = !r.error && check(r);
    if (ok) pass++;
    const preview = r.text.replace(/\s+/g, ' ').slice(0, 90);
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(24)} [${r.engine ?? r.status}] products=${r.products.length} ${preview}`);
    await new Promise((res) => setTimeout(res, GAP_MS));
  }
  console.log(`\n${pass}/${scenarios.length} scenarios passed`);
  process.exit(pass === scenarios.length ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
