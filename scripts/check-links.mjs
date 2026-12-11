#!/usr/bin/env node
/**
 * Dead-link checker. Crawls a running site from "/", follows every internal
 * <a href>, and reports links that don't return 2xx/3xx. External links are
 * checked once (HEAD, falling back to GET) but not crawled.
 *
 *   npm run dev            # in one terminal
 *   npm run check:links    # in another (defaults to http://localhost:8003)
 *   npm run check:links -- https://dhigaafashions.com --no-external
 *
 * Exits with code 1 if any broken link is found.
 */
const args = process.argv.slice(2);
const base = new URL(args.find((a) => !a.startsWith('--')) || 'http://localhost:8003');
const checkExternal = !args.includes('--no-external');
const MAX_PAGES = 500;
const CONCURRENCY = 4;
const SKIP_PREFIXES = ['/api/', '/admin', '/_next/'];

const pages = new Map(); // internal url -> status
const external = new Map(); // external url -> status
const linkSources = new Map(); // url -> Set(page that links to it)
const queue = [base.href];

function note(url, from) {
  if (!linkSources.has(url)) linkSources.set(url, new Set());
  linkSources.get(url).add(from);
}

function extractLinks(html, pageUrl) {
  const out = [];
  for (const m of html.matchAll(/<a\b[^>]*?\shref\s*=\s*("([^"]*)"|'([^']*)')/gi)) {
    const raw = (m[2] ?? m[3] ?? '').replace(/&amp;/g, '&').trim();
    if (!raw || raw.startsWith('#') || /^(mailto|tel|javascript|sms|whatsapp):/i.test(raw)) continue;
    try {
      const u = new URL(raw, pageUrl);
      u.hash = '';
      out.push(u);
    } catch {
      out.push({ href: raw, invalid: true });
    }
  }
  return out;
}

async function fetchStatus(url, method = 'GET') {
  try {
    const res = await fetch(url, {
      method,
      redirect: 'follow',
      headers: { 'User-Agent': 'dhigaa-link-checker' },
      signal: AbortSignal.timeout(15000),
    });
    return { status: res.status, res };
  } catch (err) {
    return { status: 0, error: err.cause?.code || err.name || String(err) };
  }
}

async function crawlPage(url) {
  const { status, res, error } = await fetchStatus(url);
  pages.set(url, error ? `ERR ${error}` : status);
  if (!res || !res.ok || !(res.headers.get('content-type') || '').includes('text/html')) return;
  const html = await res.text();
  for (const link of extractLinks(html, url)) {
    if (link.invalid) {
      note(`INVALID ${link.href}`, url);
      pages.set(`INVALID ${link.href}`, 'invalid URL');
      continue;
    }
    if (link.origin === base.origin) {
      if (SKIP_PREFIXES.some((p) => link.pathname.startsWith(p))) continue;
      note(link.href, url);
      if (!pages.has(link.href) && !queue.includes(link.href) && pages.size + queue.length < MAX_PAGES) {
        queue.push(link.href);
      }
    } else if (checkExternal && /^https?:$/.test(link.protocol)) {
      note(link.href, url);
      if (!external.has(link.href)) external.set(link.href, null);
    }
  }
}

async function run() {
  console.log(`Crawling ${base.origin} ...`);
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) {
      const next = queue.shift();
      if (pages.has(next)) continue;
      pages.set(next, 'pending');
      await crawlPage(next);
    }
  });
  await Promise.all(workers);

  if (checkExternal) {
    const urls = [...external.keys()];
    for (let i = 0; i < urls.length; i += CONCURRENCY) {
      await Promise.all(
        urls.slice(i, i + CONCURRENCY).map(async (u) => {
          let r = await fetchStatus(u, 'HEAD');
          if (r.status === 405 || r.status === 403 || r.status === 0) r = await fetchStatus(u, 'GET');
          external.set(u, r.error ? `ERR ${r.error}` : r.status);
        })
      );
    }
  }

  const isOk = (s) => typeof s === 'number' && s >= 200 && s < 400;
  // Social sites often block bots with 403/429/999; report them separately.
  const isBotBlocked = (u, s) => [403, 429, 999].includes(s) && /instagram|facebook|linkedin|google|wa\.me|whatsapp/.test(u);
  const broken = [];
  const blocked = [];
  for (const [u, s] of [...pages, ...external]) {
    if (isOk(s)) continue;
    (isBotBlocked(u, s) ? blocked : broken).push([u, s]);
  }

  console.log(`\nChecked ${pages.size} internal pages and ${external.size} external links.`);
  if (blocked.length) {
    console.log(`\n${blocked.length} external link(s) refused the checker (bot protection) — check by hand:`);
    for (const [u, s] of blocked) console.log(`  ${s}  ${u}`);
  }
  if (!broken.length) {
    console.log('\nNo broken links found.');
    return;
  }
  console.log(`\n${broken.length} broken link(s):`);
  for (const [u, s] of broken) {
    console.log(`  ${s}  ${u}`);
    for (const from of linkSources.get(u) ?? []) console.log(`        linked from ${from}`);
  }
  process.exitCode = 1;
}

run();
