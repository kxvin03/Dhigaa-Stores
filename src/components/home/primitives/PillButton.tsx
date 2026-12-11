import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

type Variant = 'dark' | 'light' | 'gold';

const styles: Record<Variant, { root: string; chip: string }> = {
  dark: {
    root: 'bg-espresso text-cream ring-1 ring-secondary/50 hover:bg-[#3C2F28] dark:bg-secondary dark:text-[#1B1512] dark:hover:bg-[#CFAC42]',
    chip: 'bg-cream text-espresso dark:bg-[#1B1512] dark:text-cream',
  },
  light: {
    root: 'bg-white text-espresso ring-1 ring-black/5 hover:bg-[#FAF7F2]',
    chip: 'bg-cream text-[#8B1E2E]',
  },
  gold: {
    root: 'bg-secondary text-[#1B1512] hover:bg-[#CFAC42]',
    chip: 'bg-[#1B1512] text-cream',
  },
};

interface BaseProps {
  children: React.ReactNode;
  variant?: Variant;
  icon?: React.ReactNode;
  className?: string;
  size?: 'md' | 'lg';
}

type PillButtonProps = BaseProps &
  (
    | ({ href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className'>)
    | ({ href?: undefined } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className'>)
  );

/** House pill button: label + circular arrow chip. Renders a Link when `href` is set. */
export default function PillButton({
  children,
  variant = 'dark',
  icon,
  className,
  size = 'lg',
  ...rest
}: PillButtonProps) {
  const s = styles[variant];
  const cls = cn(
    'group inline-flex items-center gap-3 rounded-full font-semibold shadow-card transition-[transform,background-color,box-shadow] duration-base ease-out-expo hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none',
    size === 'lg' ? 'pl-7 pr-2 py-2 text-base md:text-lg' : 'pl-5 pr-1.5 py-1.5 text-sm',
    s.root,
    className
  );
  const chip = (
    <span
      aria-hidden
      className={cn(
        'grid place-items-center rounded-full transition-transform duration-base ease-out-expo group-hover:rotate-45',
        size === 'lg' ? 'w-10 h-10' : 'w-8 h-8',
        s.chip
      )}
    >
      {icon ?? <ArrowUpRight className="w-4 h-4" />}
    </span>
  );

  if ('href' in rest && rest.href !== undefined) {
    const { href, ...anchorRest } = rest as { href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>;
    const isHash = href.startsWith('#');
    const isExternal = /^https?:/.test(href);
    if (isHash || isExternal) {
      return (
        <a
          href={href}
          className={cls}
          {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          {...anchorRest}
        >
          <span>{children}</span>
          {chip}
        </a>
      );
    }
    return (
      <Link href={href} className={cls} {...anchorRest}>
        <span>{children}</span>
        {chip}
      </Link>
    );
  }

  const buttonRest = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button type="button" className={cls} {...buttonRest}>
      <span>{children}</span>
      {chip}
    </button>
  );
}
