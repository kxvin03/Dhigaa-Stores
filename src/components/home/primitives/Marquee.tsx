import React from 'react';
import { cn } from '@/lib/utils';

interface MarqueeProps {
  children: React.ReactNode;
  direction?: 'x' | 'y';
  reverse?: boolean;
  /** Seconds per loop. */
  duration?: number;
  className?: string;
  trackClassName?: string;
}

/**
 * Continuous CSS marquee. Content is rendered twice (the copy is aria-hidden)
 * and the track translates by -50%. Pauses on hover; stops entirely under
 * prefers-reduced-motion (see globals.css).
 */
export default function Marquee({
  children,
  direction = 'x',
  reverse,
  duration = 60,
  className,
  trackClassName,
}: MarqueeProps) {
  const track = direction === 'x' ? 'marquee-track-x' : 'marquee-track-y';
  return (
    <div className={cn('marquee overflow-hidden', className)}>
      <div
        className={cn(track, trackClassName)}
        style={
          {
            '--marquee-duration': `${duration}s`,
            '--marquee-direction': reverse ? 'reverse' : 'normal',
          } as React.CSSProperties
        }
      >
        <div className={cn('flex shrink-0', direction === 'y' && 'flex-col')}>{children}</div>
        <div aria-hidden className={cn('flex shrink-0', direction === 'y' && 'flex-col')}>
          {children}
        </div>
      </div>
    </div>
  );
}
