'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { CatalogProduct } from '@/lib/catalog';
import ProductOverlay from './ProductOverlay';

export type OverlayMode = 'rail' | 'default';

interface OverlayState {
  list: CatalogProduct[];
  index: number;
  mode: OverlayMode;
  returnFocus: HTMLElement | null;
}

interface OverlayApi {
  open: (
    list: CatalogProduct[],
    index: number,
    opts?: { mode?: OverlayMode; returnFocus?: HTMLElement | null }
  ) => void;
  close: () => void;
  /** Product id currently shown (used by the rail to hide its source hanger). */
  activeId: string | null;
}

const Ctx = createContext<OverlayApi | null>(null);

/** One shared product overlay for every homepage section. */
export function ProductOverlayProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<OverlayState | null>(null);

  const open = useCallback<OverlayApi['open']>((list, index, opts) => {
    if (!list.length) return;
    setState({
      list,
      index: Math.max(0, Math.min(list.length - 1, index)),
      mode: opts?.mode ?? 'default',
      returnFocus: opts?.returnFocus ?? (document.activeElement as HTMLElement | null),
    });
  }, []);

  const close = useCallback(() => setState(null), []);

  const api = useMemo<OverlayApi>(
    () => ({ open, close, activeId: state ? state.list[state.index]?.id ?? null : null }),
    [open, close, state]
  );

  return (
    <Ctx.Provider value={api}>
      {children}
      <AnimatePresence>
        {state && (
          <ProductOverlay
            key="product-overlay"
            list={state.list}
            index={state.index}
            mode={state.mode}
            returnFocus={state.returnFocus}
            onIndexChange={(i) => setState((s) => (s ? { ...s, index: i } : s))}
            onClose={close}
          />
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}

export function useProductOverlay() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useProductOverlay must be used inside ProductOverlayProvider');
  return ctx;
}
