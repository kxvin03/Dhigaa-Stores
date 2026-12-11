'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CatalogProduct } from '@/lib/catalog';
import type { AssistantEngine, AssistantEvent, AssistantTurn, TrackedOrder } from '@/lib/assistant/types';

export type ChatItem =
  | { id: string; kind: 'user'; text: string }
  | {
      id: string;
      kind: 'assistant';
      text: string;
      streaming?: boolean;
      products?: CatalogProduct[];
      suggestions?: string[];
      orderLookup?: { orderNumber?: string; done?: boolean };
      handoff?: { url: string; label: string };
      engine?: AssistantEngine;
      error?: boolean;
    }
  | { id: string; kind: 'order'; order: TrackedOrder };

const STORAGE_KEY = 'dhigaa_ai_chat_v1';
const IDLE_TIMEOUT_MS = 45_000;
const uid = () => Math.random().toString(36).slice(2, 10);

/** What the server sees: text only. Order cards become a short, contact-free summary. */
function toTurns(items: ChatItem[]): AssistantTurn[] {
  return items.flatMap<AssistantTurn>((item) => {
    if (item.kind === 'user') return [{ role: 'user', content: item.text }];
    if (item.kind === 'assistant') return item.text.trim() && !item.error ? [{ role: 'assistant', content: item.text }] : [];
    const o = item.order;
    const summary = [
      `Order lookup result (shown to the shopper as a card): order ${o.orderNumber}, status ${o.status}`,
      o.courierPartner ? `courier ${o.courierPartner}` : '',
      o.trackingNumber ? `tracking number ${o.trackingNumber}` : '',
      o.estimatedDelivery ? `estimated delivery ${new Date(o.estimatedDelivery).toDateString()}` : '',
      `payment ${o.paymentMethod} (${o.paymentStatus})`,
      `items: ${o.items.map((i) => `${i.quantity} x ${i.productName}`).join(', ')}`,
    ]
      .filter(Boolean)
      .join('; ');
    return [{ role: 'user', content: summary }];
  });
}

export function productSlugFromPath(path: string | null): string | null {
  const m = path?.match(/^\/products\/([a-z0-9-]{1,120})\/?$/i);
  return m ? m[1].toLowerCase() : null;
}

export function useAssistant(pathname: string) {
  const [items, setItems] = useState<ChatItem[]>([]);
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const itemsRef = useRef<ChatItem[]>([]);
  itemsRef.current = items;

  // Restore this visit's conversation.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatItem[];
        if (Array.isArray(parsed)) setItems(parsed.map((i) => (i.kind === 'assistant' ? { ...i, streaming: false } : i)));
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (busy) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(-40)));
    } catch {
      /* storage full or disabled */
    }
  }, [items, busy]);

  const patch = useCallback((id: string, fn: (item: Extract<ChatItem, { kind: 'assistant' }>) => Partial<Extract<ChatItem, { kind: 'assistant' }>>) => {
    setItems((prev) => prev.map((i) => (i.id === id && i.kind === 'assistant' ? { ...i, ...fn(i) } : i)));
  }, []);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim().slice(0, 2000);
      if (!text || busy) return;
      const userItem: ChatItem = { id: uid(), kind: 'user', text };
      const replyId = uid();
      const history = [...itemsRef.current, userItem];
      setItems([...history, { id: replyId, kind: 'assistant', text: '', streaming: true }]);
      setBusy(true);

      const controller = new AbortController();
      abortRef.current = controller;
      // Give up if the server sends nothing for a while, so the chat never stays stuck.
      let timedOut = false;
      let idle: ReturnType<typeof setTimeout> | undefined;
      const arm = () => {
        clearTimeout(idle);
        idle = setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, IDLE_TIMEOUT_MS);
      };
      arm();
      try {
        const res = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: toTurns(history).slice(-20),
            page: { path: pathname, productSlug: productSlugFromPath(pathname) },
          }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error || 'The assistant is unavailable right now.');
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        const handle = (event: AssistantEvent) => {
          switch (event.type) {
            case 'text':
              patch(replyId, (i) => ({ text: i.text + event.delta }));
              break;
            case 'products':
              patch(replyId, (i) => ({ products: [...(i.products ?? []), ...event.products].slice(0, 8) }));
              break;
            case 'suggestions':
              patch(replyId, () => ({ suggestions: event.items }));
              break;
            case 'order_lookup':
              patch(replyId, () => ({ orderLookup: { orderNumber: event.orderNumber } }));
              break;
            case 'handoff':
              patch(replyId, () => ({ handoff: { url: event.url, label: event.label } }));
              break;
            case 'done':
              patch(replyId, () => ({ engine: event.engine, streaming: false }));
              break;
            case 'error':
              patch(replyId, (i) => ({ text: i.text || event.message, error: !i.text, streaming: false }));
              break;
          }
        };
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          arm();
          buffer += decoder.decode(value, { stream: true });
          let nl: number;
          while ((nl = buffer.indexOf('\n')) >= 0) {
            const line = buffer.slice(0, nl).trim();
            buffer = buffer.slice(nl + 1);
            if (!line) continue;
            try {
              handle(JSON.parse(line) as AssistantEvent);
            } catch {
              /* skip a malformed line */
            }
          }
        }
      } catch (err) {
        if (timedOut) {
          patch(replyId, (i) => ({
            text: i.text || 'This is taking longer than usual. Please try again in a moment.',
            error: !i.text,
          }));
        } else if ((err as Error)?.name !== 'AbortError') {
          patch(replyId, (i) => ({
            text: i.text || (err instanceof Error ? err.message : 'Something went wrong. Please try again.'),
            error: !i.text,
          }));
        }
      } finally {
        clearTimeout(idle);
        patch(replyId, () => ({ streaming: false }));
        setBusy(false);
        abortRef.current = null;
      }
    },
    [busy, pathname, patch]
  );

  const addOrder = useCallback((replyId: string, order: TrackedOrder) => {
    setItems((prev) => [
      ...prev.map((i) =>
        i.id === replyId && i.kind === 'assistant' ? { ...i, orderLookup: { ...i.orderLookup, done: true } } : i
      ),
      { id: uid(), kind: 'order' as const, order },
    ]);
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setItems([]);
    setBusy(false);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  return { items, busy, send, addOrder, reset };
}
