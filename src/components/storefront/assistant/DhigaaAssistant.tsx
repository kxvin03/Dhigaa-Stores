'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useStoreSettings } from '@/context/StoreConfigContext';
import { useCart } from '@/context/CartContext';
import { DEFAULT_SETTINGS, whatsappUrl } from '@/lib/storeConfigShared';
import { ASSISTANT_OPEN_EVENT, type AssistantOpenDetail } from '@/lib/assistant/types';
import AssistantLauncher from './AssistantLauncher';
import AssistantPanel from './AssistantPanel';
import { productSlugFromPath, useAssistant } from './useAssistant';

const GREETED_KEY = 'dhigaa_ai_greeted';
const GREETING_DELAY_MS = 6000;

/** Dhigaa AI: floating launcher + chat panel, mounted once in the root layout. */
export default function DhigaaAssistant() {
  const pathname = usePathname() || '/';
  const settings = useStoreSettings();
  const { items, busy, send, addOrder, reset } = useAssistant(pathname);
  const [open, setOpen] = useState(false);
  const [showGreeting, setShowGreeting] = useState(false);
  const [unread, setUnread] = useState(false);

  const { isDrawerOpen } = useCart();
  const hidden = pathname.startsWith('/admin') || settings.assistantEnabled === false;

  // Adding to bag opens the cart drawer; step aside so it is visible (the chat is kept).
  useEffect(() => {
    if (isDrawerOpen) setOpen(false);
  }, [isDrawerOpen]);

  // Greet once per visit, a few seconds after arriving.
  useEffect(() => {
    if (hidden) return;
    let greeted = false;
    try {
      greeted = sessionStorage.getItem(GREETED_KEY) === '1';
    } catch {
      /* ignore */
    }
    if (greeted) return;
    setUnread(true);
    const t = setTimeout(() => setShowGreeting(true), GREETING_DELAY_MS);
    return () => clearTimeout(t);
  }, [hidden]);

  const markGreeted = useCallback(() => {
    setShowGreeting(false);
    setUnread(false);
    try {
      sessionStorage.setItem(GREETED_KEY, '1');
    } catch {
      /* ignore */
    }
  }, []);

  const openWith = useCallback(
    (prompt?: string) => {
      markGreeted();
      setOpen(true);
      if (prompt) send(prompt);
    },
    [markGreeted, send]
  );

  // Other UI (header button, product page) opens the assistant with an event.
  useEffect(() => {
    const onOpen = (e: Event) => openWith((e as CustomEvent<AssistantOpenDetail>).detail?.prompt);
    window.addEventListener(ASSISTANT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(ASSISTANT_OPEN_EVENT, onOpen);
  }, [openWith]);

  // Lock page scroll behind the full-screen panel on phones.
  useEffect(() => {
    if (!open || !window.matchMedia('(max-width: 639px)').matches) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (hidden) return null;

  return (
    <>
      {!open && (
        <AssistantLauncher
          onOpen={openWith}
          greeting={settings.assistantGreeting ?? DEFAULT_SETTINGS.assistantGreeting}
          showGreeting={showGreeting}
          onDismissGreeting={markGreeted}
          unread={unread}
        />
      )}
      <AssistantPanel
        open={open}
        items={items}
        busy={busy}
        productSlug={productSlugFromPath(pathname)}
        onSend={send}
        onOrderFound={addOrder}
        onReset={reset}
        onClose={() => setOpen(false)}
        onHumanClick={() =>
          window.open(whatsappUrl(settings, 'Hi Dhigaa Fashions! I would like some help with my shopping.'), '_blank', 'noopener')
        }
      />
    </>
  );
}
