import React from 'react';
import { cn } from '@/lib/utils';

interface SectionHeadingProps {
  id: string;
  eyebrow?: string;
  lead: string;
  accent?: string;
  note?: React.ReactNode;
  align?: 'left' | 'center';
  className?: string;
  /** Rendered on the right side (desktop) — e.g. carousel controls. */
  aside?: React.ReactNode;
}

/** Eyebrow with gold rule + two-part headline (ink → espresso/crimson/gold gradient). */
export default function SectionHeading({
  id,
  eyebrow,
  lead,
  accent,
  note,
  align = 'left',
  className,
  aside,
}: SectionHeadingProps) {
  const centered = align === 'center';
  return (
    <div
      className={cn(
        'flex flex-col gap-6',
        centered ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between',
        className
      )}
    >
      <div className={cn('min-w-0', centered && 'flex flex-col items-center')}>
        {eyebrow && (
          <p className="flex items-center gap-3 text-eyebrow uppercase font-semibold text-ink-muted mb-4">
            <span aria-hidden className="block h-px w-8 bg-gold" />
            {eyebrow}
          </p>
        )}
        <h2 id={id} className="font-serif font-bold text-h2 text-ink">
          {lead}
          {accent && (
            <>
              {' '}
              <span className="headline-gradient">{accent}</span>
            </>
          )}
        </h2>
      </div>
      {(note || aside) && (
        <div
          className={cn(
            'flex flex-col gap-5 max-w-md',
            centered ? 'items-center' : 'md:items-end md:text-right'
          )}
        >
          {note && <p className="text-base md:text-lg leading-relaxed text-ink-soft">{note}</p>}
          {aside}
        </div>
      )}
    </div>
  );
}
