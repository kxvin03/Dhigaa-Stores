'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Gift,
  MessageCircle,
  Package,
  RotateCcw,
  Scissors,
  Search,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import AssistantAvatar from './AssistantAvatar';
import RichText from './RichText';
import { HandoffButton, OrderCard, OrderLookupForm, ProductCarousel } from './ChatCards';
import type { ChatItem } from './useAssistant';
import type { TrackedOrder } from '@/lib/assistant/types';

const CAPABILITIES = [
  { icon: Search, label: 'Find a saree', prompt: 'Help me find a saree' },
  { icon: Package, label: 'Track my order', prompt: 'Where is my order?' },
  { icon: RotateCcw, label: 'Returns & exchange', prompt: 'How do returns and exchanges work?' },
  { icon: Scissors, label: 'Blouse stitching', prompt: 'Tell me about custom blouse stitching' },
  { icon: Truck, label: 'Shipping & COD', prompt: 'What are the shipping charges and is COD available?' },
  { icon: Gift, label: 'Gift ideas', prompt: 'Suggest a silk saree gift for my mother' },
];

export default function AssistantPanel({
  open,
  items,
  busy,
  productSlug,
  onSend,
  onOrderFound,
  onReset,
  onClose,
  onHumanClick,
}: {
  open: boolean;
  items: ChatItem[];
  busy: boolean;
  productSlug: string | null;
  onSend: (text: string) => void;
  onOrderFound: (replyId: string, order: TrackedOrder) => void;
  onReset: () => void;
  onClose: () => void;
  onHumanClick: () => void;
}) {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Focus the input on open; Esc closes; Tab stays inside the panel.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && panelRef.current) {
        const nodes = panelRef.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),textarea,input,[tabindex="0"]');
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [items]);

  // Grow the input with its content (up to 4 lines).
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, [input]);

  if (!open) return null;

  const submit = (text = input) => {
    if (!text.trim() || busy) return;
    onSend(text);
    setInput('');
  };

  const lastAssistant = [...items].reverse().find((i) => i.kind === 'assistant');
  const closeOnMobile = () => {
    if (window.matchMedia('(max-width: 639px)').matches) onClose();
  };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-label="Dhigaa AI shopping assistant"
      className="dai-pop fixed z-overlay inset-0 sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[400px] sm:h-[min(660px,calc(100vh-3rem))] flex flex-col bg-[#FBF8F3] dark:bg-[#1E1714] sm:rounded-2xl shadow-[0_24px_60px_-12px_rgba(43,20,24,0.45)] border border-secondary/30 overflow-hidden"
    >
      {/* Header */}
      <div className="relative shrink-0 px-4 py-3 bg-gradient-to-br from-[#2B211C] via-[#4A1A24] to-[#6B1527] text-cream">
        <div className="flex items-center gap-3">
          <div className="relative">
            <AssistantAvatar size={42} animated />
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#3A1B20]" aria-hidden />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="font-serif text-base font-bold leading-tight">Dhigaa AI</h2>
              <span className="px-1.5 py-[1px] rounded-md bg-gradient-to-r from-[#F6E2A8] to-[#B8924A] text-[#2B211C] text-[9px] font-extrabold tracking-wider">
                AI AGENT
              </span>
            </div>
            <p className="text-[11px] text-cream/75 truncate">AI shopping assistant · online 24×7</p>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="p-2 rounded-full text-cream/70 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Start a new chat"
            title="New chat"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-cream/70 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close assistant"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Conversation */}
      <div ref={logRef} className="dai-scroll flex-1 overflow-y-auto px-3.5 py-4 space-y-4" role="log" aria-live="polite" aria-relevant="additions">
        {items.length === 0 ? (
          <div className="space-y-4">
            <div className="text-center space-y-2 pt-2">
              <div className="mx-auto w-fit">
                <AssistantAvatar size={64} animated />
              </div>
              <h3 className="font-serif text-lg font-bold text-espresso dark:text-cream">Vanakkam! I&apos;m Dhigaa AI</h3>
              <p className="text-xs text-primary dark:text-blush max-w-[280px] mx-auto leading-relaxed">
                Your AI shopping assistant. Ask me to find the perfect saree, track an order, or explain delivery, returns and
                stitching. English, தமிழ் or हिन्दी.
              </p>
            </div>
            {productSlug && (
              <button
                type="button"
                onClick={() => submit('Tell me about this product: fabric, zari, delivery and how to style it')}
                className="w-full flex items-center gap-2 p-3 rounded-xl bg-gradient-to-r from-secondary/20 to-secondary/5 border border-secondary/40 text-left text-xs font-semibold text-espresso dark:text-cream hover:border-secondary transition-colors"
              >
                <Sparkles className="w-4 h-4 text-secondary shrink-0" /> Ask about the piece you&apos;re viewing
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              {CAPABILITIES.map(({ icon: Icon, label, prompt }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => submit(prompt)}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-[#281F1A] border border-secondary/25 text-left text-[11px] font-semibold text-espresso dark:text-cream hover:border-secondary hover:-translate-y-0.5 transition-all"
                >
                  <span className="grid place-items-center w-7 h-7 rounded-lg bg-secondary/15 text-[#8A6A2E] dark:text-secondary shrink-0">
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onHumanClick}
              className="w-full flex items-center justify-center gap-1.5 text-[11px] font-semibold text-primary dark:text-blush hover:text-espresso dark:hover:text-cream"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Prefer a person? Chat with our Erode team
            </button>
          </div>
        ) : (
          items.map((item) => {
            if (item.kind === 'user') {
              return (
                <div key={item.id} className="flex justify-end">
                  <div className="max-w-[82%] px-3.5 py-2 rounded-2xl rounded-br-md bg-espresso text-cream dark:bg-secondary dark:text-[#1B1512] text-xs leading-relaxed whitespace-pre-wrap break-words">
                    {item.text}
                  </div>
                </div>
              );
            }
            if (item.kind === 'order') {
              return (
                <div key={item.id} className="pl-8">
                  <OrderCard order={item.order} />
                </div>
              );
            }
            const isLast = item.id === lastAssistant?.id;
            return (
              <div key={item.id} className="flex gap-2">
                <div className="shrink-0 pt-0.5">
                  <AssistantAvatar size={26} />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  {(item.text || item.streaming) && (
                    <div
                      className={`w-fit max-w-full px-3.5 py-2.5 rounded-2xl rounded-tl-md text-xs leading-relaxed break-words ${
                        item.error
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-white dark:bg-[#281F1A] text-espresso dark:text-cream border border-secondary/20 shadow-[0_1px_2px_rgba(43,33,28,0.06)]'
                      }`}
                    >
                      {item.text ? (
                        <RichText text={item.text} onNavigate={closeOnMobile} />
                      ) : (
                        <span className="dai-typing flex gap-1 py-1 text-secondary" aria-label="Dhigaa AI is typing">
                          <span />
                          <span />
                          <span />
                        </span>
                      )}
                    </div>
                  )}
                  {item.products && <ProductCarousel products={item.products} onNavigate={closeOnMobile} onOpenBag={onClose} />}
                  {item.orderLookup && !item.orderLookup.done && (
                    <OrderLookupForm initialOrderNumber={item.orderLookup.orderNumber} onFound={(o) => onOrderFound(item.id, o)} />
                  )}
                  {item.handoff && <HandoffButton url={item.handoff.url} label={item.handoff.label} />}
                  {isLast && !busy && item.suggestions && item.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {item.suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => submit(s)}
                          className="px-3 py-1.5 rounded-full border border-secondary/45 bg-white/70 dark:bg-transparent text-[11px] font-semibold text-[#6B4F22] dark:text-secondary hover:bg-secondary hover:text-white hover:border-secondary transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Composer */}
      <div className="shrink-0 border-t border-secondary/20 bg-white/80 dark:bg-[#1B1512] px-3 pt-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex items-end gap-2 rounded-2xl border border-secondary/40 bg-white dark:bg-[#281F1A] pl-3.5 pr-1.5 py-1.5 focus-within:border-secondary focus-within:ring-2 focus-within:ring-secondary/20"
        >
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            maxLength={2000}
            placeholder="Ask Dhigaa AI anything…"
            aria-label="Message Dhigaa AI"
            className="flex-1 resize-none bg-transparent py-1.5 text-base sm:text-[13px] text-espresso dark:text-cream placeholder:text-rt-muted focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || busy}
            className="grid place-items-center w-8 h-8 rounded-full bg-gradient-to-br from-[#D4AE62] to-[#8A6A2E] text-white disabled:opacity-35 transition-opacity shrink-0"
            aria-label="Send message"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </form>
        <p className="mt-1.5 text-center text-[10px] text-rt-muted">
          Dhigaa AI is an AI assistant and can make mistakes. Please check details on the product page.
        </p>
      </div>
    </div>
  );
}
