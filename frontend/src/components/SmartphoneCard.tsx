import { ArrowUpRight, GitCompare, Heart } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import type { Smartphone } from '../types';
import { formatMoney } from '../utils/formatters';
import { PriceMovementPill } from './PriceBadge';

export function SmartphoneCard({
  smartphone,
  variant = 'light',
}: {
  smartphone: Smartphone;
  variant?: 'light' | 'dark';
}) {
  const navigate = useNavigate();
  const { user, favoriteSmartphoneIds, toggleSmartphoneFavorite } = useAuth();
  const { compareIds, toggleCompareId } = useMarket();

  const isFav = favoriteSmartphoneIds.has(smartphone.id);
  const isCompared = compareIds.includes(smartphone.id);
  const price = smartphone.startingPrice;

  const handleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/auth');
      return;
    }
    await toggleSmartphoneFavorite(smartphone.id);
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCompareId(smartphone.id);
  };

  const isDark = variant === 'dark';

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-3xl transition-all duration-300 hover:-translate-y-1.5 ${
        isDark
          ? 'border border-white/10 bg-charcoal text-white shadow-cinematic hover:border-lavender/40'
          : 'border border-slate-200/80 bg-white text-obsidian shadow-card hover:border-lavender/50 hover:shadow-card-hover dark:border-white/10 dark:bg-charcoal dark:text-white'
      }`}
    >
      {/* Visual Stage */}
      <div
        className={`relative px-5 pt-5 pb-2 ${
          isDark ? 'bg-gradient-to-b from-white/[0.03] to-transparent' : 'bg-pearl/70 dark:bg-white/[0.03]'
        }`}
      >
        <div className="flex items-center justify-between">
          <span
            className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${
              isDark ? 'text-lavender-soft' : 'text-muted'
            }`}
          >
            {smartphone.brand?.name}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCompare}
              title={isCompared ? 'Remove from comparison' : 'Compare smartphone'}
              className={`rounded-full p-1.5 transition-colors ${
                isCompared
                  ? 'bg-lavender text-obsidian'
                  : isDark
                    ? 'bg-white/10 text-muted hover:text-white'
                    : 'bg-white text-slate-500 shadow-sm hover:text-obsidian dark:bg-white/10 dark:text-muted'
              }`}
            >
              <GitCompare className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFavorite}
              title={isFav ? 'Remove from favorites' : 'Save smartphone'}
              className={`rounded-full p-1.5 transition-colors ${
                isFav
                  ? 'bg-loss/15 text-loss'
                  : isDark
                    ? 'bg-white/10 text-muted hover:text-loss'
                    : 'bg-white text-slate-500 shadow-sm hover:text-loss dark:bg-white/10 dark:text-muted'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        <Link to={`/smartphones/${smartphone.slug}`} className="mt-2 block">
          <div className="flex h-52 items-center justify-center">
            <img
              src={smartphone.primaryImageUrl || '/phones/galaxy-s24-ultra.svg'}
              alt={`${smartphone.brand?.name ?? ''} ${smartphone.model}`}
              loading="lazy"
              className="h-48 w-48 object-contain transition-transform duration-500 ease-out group-hover:scale-105"
            />
          </div>
        </Link>
      </div>

      {/* Minimal Editorial Content */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <Link to={`/smartphones/${smartphone.slug}`} className="block">
            <h3 className="text-lg font-semibold tracking-tight transition-colors group-hover:text-lavender-deep dark:group-hover:text-lavender">
              {smartphone.model}
            </h3>
          </Link>

          <p className="mt-1 line-clamp-1 text-xs text-muted">
            {[
              smartphone.specifications?.screenSize,
              smartphone.specifications?.processor?.split('(')[0].trim(),
            ]
              .filter(Boolean)
              .join(' · ') || 'Full specifications'}
          </p>
        </div>

        <div className="mt-5 flex items-end justify-between gap-2 border-t border-slate-100 pt-4 dark:border-white/10">
          {price ? (
            <div>
              <p className="text-[11px] font-medium text-muted">
                {price.market?.city?.name || 'Market Price'}
              </p>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="tabular-nums text-base font-bold">
                  {formatMoney(price.displayPriceAmount, price.displayCurrency)}
                </span>
                <PriceMovementPill percentageChange={price.percentageChange} />
              </div>
            </div>
          ) : (
            <span className="text-xs text-muted">View regional pricing</span>
          )}

          <Link
            to={`/smartphones/${smartphone.slug}`}
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-200 group-hover:scale-105 ${
              isDark
                ? 'bg-white/10 text-white group-hover:bg-lavender group-hover:text-obsidian'
                : 'bg-obsidian text-white group-hover:bg-lavender group-hover:text-obsidian dark:bg-white/10 dark:text-white'
            }`}
            aria-label={`View ${smartphone.model} details`}
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
