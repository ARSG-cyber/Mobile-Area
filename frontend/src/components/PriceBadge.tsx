import { ArrowDownRight, ArrowUpRight, Info, Minus, ShieldCheck } from 'lucide-react';
import type { FormattedMarketPrice, PriceCategory, VerificationStatus } from '../types';
import { formatCategoryLabel, formatMoney, formatVerificationLabel } from '../utils/formatters';

export function PriceMovementPill({ percentageChange }: { percentageChange: number | null }) {
  if (percentageChange === null || percentageChange === undefined) {
    return (
      <span className="ma-badge bg-white/10 text-muted">
        <Minus className="h-3 w-3" />
        New
      </span>
    );
  }

  if (percentageChange < -0.05) {
    return (
      <span className="ma-badge tabular-nums bg-gain/15 text-gain ring-1 ring-gain/30">
        <ArrowDownRight className="h-3.5 w-3.5" />
        {Math.abs(percentageChange).toFixed(2)}%
      </span>
    );
  }

  if (percentageChange > 0.05) {
    return (
      <span className="ma-badge tabular-nums bg-loss/15 text-loss ring-1 ring-loss/30">
        <ArrowUpRight className="h-3.5 w-3.5" />
        +{percentageChange.toFixed(2)}%
      </span>
    );
  }

  return (
    <span className="ma-badge tabular-nums bg-slate-200/70 text-slate-600 dark:bg-white/10 dark:text-muted">
      <Minus className="h-3 w-3" />
      0.00%
    </span>
  );
}

export function PriceCategoryBadge({ category }: { category: PriceCategory }) {
  const styles: Record<PriceCategory, string> = {
    OFFICIAL_RETAIL: 'bg-lavender/20 text-lavender-deep dark:text-lavender-soft',
    REGIONAL_RETAIL: 'bg-slate-200/80 text-obsidian dark:bg-white/10 dark:text-white',
    VERIFIED_MARKET: 'bg-gain/15 text-gain',
    ESTIMATED_MARKET: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-muted',
  };

  return <span className={`ma-badge ${styles[category]}`}>{formatCategoryLabel(category)}</span>;
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const info = formatVerificationLabel(status);
  const styles = {
    emerald: 'bg-gain/15 text-gain',
    blue: 'bg-lavender/20 text-lavender-deep dark:text-lavender-soft',
    amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    slate: 'bg-slate-200/70 text-slate-600 dark:bg-white/10 dark:text-muted',
  };

  return (
    <span className={`ma-badge ${styles[info.tone]}`}>
      {status === 'VERIFIED' ? <ShieldCheck className="h-3 w-3" /> : <Info className="h-3 w-3" />}
      {info.label}
    </span>
  );
}

export function PriceDisplayBlock({
  price,
  compact = false,
}: {
  price: FormattedMarketPrice;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-baseline gap-2.5">
        <span className="tabular-nums text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {formatMoney(price.displayPriceAmount, price.displayCurrency)}
        </span>
        <PriceMovementPill percentageChange={price.percentageChange} />
      </div>

      {price.isConverted && (
        <p className="mt-1 text-[11px] font-medium text-amber-600 dark:text-amber-300">
          Converted estimate from native {formatMoney(price.nativePriceAmount, price.nativeCurrency)} (not local market price)
        </p>
      )}

      {!compact && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <PriceCategoryBadge category={price.priceCategory} />
          <VerificationBadge status={price.verificationStatus} />
        </div>
      )}
    </div>
  );
}
