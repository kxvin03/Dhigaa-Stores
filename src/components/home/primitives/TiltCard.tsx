'use client';

import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useFinePointer } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** Max tilt in degrees. */
  max?: number;
  disabled?: boolean;
}

/**
 * Subtle pointer tilt + press feedback. Only active on fine pointers that can
 * hover and when reduced motion is off. Writes CSS variables inside rAF — no
 * React re-render per pointer move.
 */
export default function TiltCard({ children, className, style, max = 6, disabled }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const enabled = fine && !reduced && !disabled;

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const set = (rx: number, ry: number, gx = 50, gy = 50) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      el.style.setProperty('--rx', `${rx}deg`);
      el.style.setProperty('--ry', `${ry}deg`);
      el.style.setProperty('--gx', `${gx}%`);
      el.style.setProperty('--gy', `${gy}%`);
    });
  };

  const onMove = (e: React.PointerEvent) => {
    if (!enabled || e.pointerType !== 'mouse') return;
    const r = ref.current!.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    set((0.5 - py) * max * 2, (px - 0.5) * max * 2, px * 100, py * 100);
  };

  const reset = () => {
    set(0, 0);
    ref.current?.style.setProperty('--press', '1');
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={reset}
      onPointerDown={() => enabled && ref.current?.style.setProperty('--press', '0.97')}
      onPointerUp={() => ref.current?.style.setProperty('--press', '1')}
      onPointerCancel={reset}
      className={cn('relative will-change-transform', className)}
      style={{
        transform: enabled
          ? 'perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) scale(var(--press, 1))'
          : undefined,
        transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        ...style,
      }}
    >
      {children}
      {enabled && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-base group-hover/tilt:opacity-100"
          style={{
            background:
              'radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,0.22), transparent 55%)',
          }}
        />
      )}
    </div>
  );
}
