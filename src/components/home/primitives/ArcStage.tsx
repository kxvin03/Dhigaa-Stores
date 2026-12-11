'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';

export interface Pose {
  x?: number;
  y?: number;
  z?: number;
  rotate?: number;
  rotateY?: number;
  scale?: number;
  opacity?: number;
  blur?: number;
}

export interface LayoutCtx {
  width: number;
  isMobile: boolean;
  reduced: boolean;
}

export interface ArcStageProps<T> {
  items: T[];
  index: number;
  onIndexChange: (i: number) => void;
  getKey: (item: T) => string;
  /** Pose for an item at signed distance `d` from the active slot (fractional while dragging). */
  layout: (d: number, ctx: LayoutCtx) => Pose;
  renderItem: (item: T, state: { active: boolean; d: number; i: number }) => React.ReactNode;
  /** Called when the already-active item is clicked (side items become active instead). */
  onActivate?: (item: T, i: number) => void;
  /** Pixels of horizontal drag that equal one step. */
  stepPx: (ctx: LayoutCtx) => number;
  /** Items rendered either side of the active one. */
  window?: number;
  mobileWindow?: number;
  loop?: boolean;
  /** Accessible name of the carousel region. */
  label: string;
  /** Accessible name for each slide, e.g. "Aadya, 1 of 8". */
  itemLabel?: (item: T, i: number) => string;
  className?: string;
  itemClassName?: string;
  perspective?: number;
}

const SPRING = { type: 'spring' as const, stiffness: 240, damping: 30, mass: 0.9 };

/**
 * Generic positioned carousel ("arc", "fan", "coverflow"…).
 *
 * - Pointer drag (mouse + touch) with `touch-action: pan-y`, so vertical page
 *   scrolling keeps working on phones; a horizontal intent threshold decides
 *   whether a gesture is a drag.
 * - A drag never turns into a click: the click that follows a drag is swallowed.
 * - Clicking a side item makes it active; clicking the active item calls `onActivate`.
 * - ←/→/Home/End keys when the region is focused.
 * - Reduced motion: no rotation, depth or blur; short cross-fades.
 * - Only transforms, opacity and (desktop) blur are animated.
 */
export default function ArcStage<T>({
  items,
  index,
  onIndexChange,
  getKey,
  layout,
  renderItem,
  onActivate,
  stepPx,
  window: win = 3,
  mobileWindow = 1,
  loop = false,
  label,
  itemLabel,
  className,
  itemClassName,
  perspective = 1400,
}: ArcStageProps<T>) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1200);
  const [dragSteps, setDragSteps] = useState(0);
  const isMobile = useIsMobile();
  const reduced = !!useReducedMotion();
  const ctx: LayoutCtx = { width, isMobile, reduced };
  const n = items.length;
  const visible = isMobile ? mobileWindow : win;

  const drag = useRef({ id: -1, x0: 0, y0: 0, active: false, moved: false });
  const prevD = useRef(new Map<string, number>());

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const go = useCallback(
    (i: number) => {
      if (n === 0) return;
      const next = loop ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
      if (next !== index) onIndexChange(next);
    },
    [index, loop, n, onIndexChange]
  );

  const rel = (i: number) => {
    let d = i - (index + dragSteps);
    if (loop && n > 1) {
      d = ((d % n) + n) % n;
      if (d > n / 2) d -= n;
    }
    return d;
  };

  // ---- pointer drag -------------------------------------------------------
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || n < 2) return;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, active: false, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = drag.current;
    if (s.id !== e.pointerId) return;
    const dx = e.clientX - s.x0;
    const dy = e.clientY - s.y0;
    if (!s.active) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        s.active = true;
        s.moved = true;
        try {
          stageRef.current?.setPointerCapture(e.pointerId);
        } catch {}
      } else if (Math.abs(dy) > 12) {
        s.id = -1; // vertical intent — leave it to the page scroll
      }
      return;
    }
    let steps = -dx / Math.max(40, stepPx(ctx));
    if (!loop) {
      // rubber-band at the ends
      const target = index + steps;
      if (target < 0) steps = -index + target * 0.25;
      if (target > n - 1) steps = n - 1 - index + (target - (n - 1)) * 0.25;
    }
    setDragSteps(steps);
  };

  const endDrag = (e: React.PointerEvent) => {
    const s = drag.current;
    if (s.id !== e.pointerId) return;
    if (s.active) {
      const dx = e.clientX - s.x0;
      let steps = Math.round(-dx / Math.max(40, stepPx(ctx)));
      if (steps === 0 && Math.abs(dx) > 36) steps = dx < 0 ? 1 : -1;
      go(index + steps);
    }
    s.id = -1;
    s.active = false;
    setDragSteps(0);
  };

  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      drag.current.moved = false;
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget && (e.target as HTMLElement).closest('input,select,textarea'))
      return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(index + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(index - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      go(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      go(n - 1);
    }
  };

  const dragging = dragSteps !== 0;

  return (
    <div
      ref={stageRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClickCapture={onClickCapture}
      onDragStart={(e) => e.preventDefault()}
      className={cn(
        'relative select-none cursor-grab active:cursor-grabbing rounded-3xl',
        className
      )}
      style={{ perspective: reduced ? undefined : perspective, touchAction: 'pan-y' }}
    >
      {items.map((item, i) => {
        const key = getKey(item);
        const d = rel(i);
        if (Math.abs(d) > visible + 0.6) {
          prevD.current.delete(key);
          return null;
        }
        const raw = layout(d, ctx);
        const pose: Pose = reduced
          ? { x: raw.x, y: 0, scale: raw.scale, opacity: raw.opacity, rotate: 0, rotateY: 0, z: 0, blur: 0 }
          : raw;
        const last = prevD.current.get(key);
        const jumped = last !== undefined && Math.abs(last - d) > 1.5;
        prevD.current.set(key, d);
        const active = Math.round(d) === 0 && Math.abs(d) < 0.5;
        const blur = isMobile ? 0 : pose.blur ?? 0;

        return (
          <div
            key={key}
            className="absolute left-1/2 top-0 -translate-x-1/2"
            style={{ zIndex: 100 - Math.round(Math.abs(d) * 10), transformStyle: 'preserve-3d' }}
            aria-hidden={!active}
            aria-roledescription="slide"
            aria-label={itemLabel ? itemLabel(item, i) : undefined}
            onClickCapture={(e) => {
              if (drag.current.moved) return; // stage handler swallows it
              if (!active) {
                e.preventDefault();
                e.stopPropagation();
                go(i);
              }
            }}
            onClick={() => {
              if (active && onActivate) onActivate(item, i);
            }}
          >
            <motion.div
              className={cn('will-change-transform', itemClassName)}
              initial={false}
              animate={{
                x: pose.x ?? 0,
                y: pose.y ?? 0,
                z: pose.z ?? 0,
                rotate: pose.rotate ?? 0,
                rotateY: pose.rotateY ?? 0,
                scale: pose.scale ?? 1,
                opacity: pose.opacity ?? 1,
                filter: blur > 0.1 ? `blur(${blur}px)` : 'blur(0px)',
              }}
              transition={
                dragging || jumped
                  ? { duration: 0 }
                  : reduced
                  ? { duration: 0.2, ease: 'easeOut' }
                  : SPRING
              }
            >
              {renderItem(item, { active, d, i })}
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}

/** Shared prev / next / counter control row. */
export function CarouselControls({
  index,
  count,
  label,
  onPrev,
  onNext,
  className,
  hint = 'Drag, swipe or use arrow keys',
  dark,
}: {
  index: number;
  count: number;
  label?: string;
  onPrev: () => void;
  onNext: () => void;
  className?: string;
  hint?: string | null;
  dark?: boolean;
}) {
  const btn = cn(
    'grid place-items-center w-11 h-11 rounded-full border transition-colors duration-fast disabled:opacity-35 disabled:pointer-events-none',
    dark
      ? 'border-white/25 text-white hover:bg-white/10'
      : 'border-ink/15 text-ink hover:border-gold hover:text-gold bg-surface-raised'
  );
  return (
    <div className={cn('flex items-center gap-4', className)}>
      <button type="button" className={btn} onClick={onPrev} aria-label="Previous">
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.6}>
          <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div className="min-w-0 flex-1">
        <div className="h-px w-full bg-ink/10 relative overflow-hidden rounded">
          <span
            className="absolute inset-y-0 left-0 bg-gold transition-[width] duration-slow ease-out-expo"
            style={{ width: `${((index + 1) / Math.max(1, count)) * 100}%` }}
          />
        </div>
        <p className="mt-2 text-xs tracking-wide text-ink-soft truncate" aria-live="polite">
          {index + 1} of {count}
          {label ? ` · ${label}` : ''}
          {hint ? <span className="hidden md:inline text-ink-soft/70"> · {hint}</span> : null}
        </p>
      </div>
      <button type="button" className={btn} onClick={onNext} aria-label="Next">
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.6}>
          <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
