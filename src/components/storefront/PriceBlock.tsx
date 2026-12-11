import { formatINR } from '@/lib/currency';
import { cn } from '@/lib/utils';

/** Compare-at price struck through, sale price, and "Save X%" when there is a real discount. */
export default function PriceBlock({
  price,
  compareAtPrice,
  size = 'sm',
  className,
}: {
  price: number;
  compareAtPrice?: number | null;
  size?: 'sm' | 'lg';
  className?: string;
}) {
  const onSale = compareAtPrice != null && compareAtPrice > price;
  const save = onSale ? Math.round(((compareAtPrice! - price) / compareAtPrice!) * 100) : 0;
  const lg = size === 'lg';

  return (
    <div className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-0.5', className)}>
      {onSale && (
        <span className={cn('text-rt-muted line-through', lg ? 'text-base' : 'text-xs sm:text-[13px]')}>
          <span className="sr-only">Regular price </span>
          {formatINR(compareAtPrice!)}
        </span>
      )}
      <span className={cn('font-semibold', 'text-rt-price', lg ? 'text-2xl' : 'text-sm sm:text-[15px]')}>
        {onSale && <span className="sr-only">Sale price </span>}
        {formatINR(price)}
      </span>
      {onSale && (
        <span className={cn('font-semibold uppercase tracking-wide text-rt-save', lg ? 'text-xs' : 'text-[11px]')}>
          Save {save}%
        </span>
      )}
    </div>
  );
}
