import { useEffect, useState } from 'react';
import { ArrowLeft, Building2, ExternalLink, Heart, Info, MapPin } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PriceCategoryBadge, PriceMovementPill, VerificationBadge } from '../components/PriceBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import { useSocket } from '../context/SocketContext';
import { marketsApi } from '../services/api';
import type { MobileMarket } from '../types';
import { formatDateTime, formatMoney } from '../utils/formatters';

export function MarketDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { currency, region, setRegion, setCurrency } = useMarket();
  const { user, favoriteMarketIds, toggleMarketFavorite } = useAuth();
  const { socket, updateVersion } = useSocket();

  const [market, setMarket] = useState<MobileMarket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMarket = async () => {
    if (!slug) return;
    try {
      setLoading(true);
      setError(null);
      const data = await marketsApi.get(slug, { currency });
      setMarket(data);
    } catch (err) {
      setError((err as Error).message || 'Failed to load market information');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMarket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, currency, updateVersion]);

  useEffect(() => {
    if (!socket || !market?.id) return;
    socket.emit('join:market', market.id);
    return () => {
      socket.emit('leave:market', market.id);
    };
  }, [socket, market?.id]);

  if (loading) return <LoadingState message="Loading regional market hub..." />;
  if (error || !market) return <ErrorState message={error || 'Market not found'} onRetry={loadMarket} />;

  const isFav = favoriteMarketIds.has(market.id);
  const isActive = region.marketId === market.id;

  return (
    <div className="bg-white text-obsidian dark:bg-obsidian dark:text-white">
      {/* Dark Market Hero */}
      <section className="ma-silk-bg pb-12 pt-8 text-white">
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
          <Link
            to="/markets"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Global Markets
          </Link>

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="ma-badge bg-white/10 text-lavender-soft">
                  {market.city?.country?.flagEmoji} {market.city?.country?.name}
                </span>
                <span className="text-xs text-muted">
                  {market.city?.state?.name} → {market.city?.name}
                </span>
              </div>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                {market.name}
              </h1>
              {market.address && (
                <p className="mt-2 flex items-center gap-1.5 text-sm text-lavender-soft">
                  <MapPin className="h-4 w-4 text-lavender" />
                  {market.address}
                </p>
              )}
              {market.description && (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
                  {market.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (!market.city?.country || !market.city.state) return;
                  setRegion({
                    countryId: market.city.country.id,
                    countryName: market.city.country.name,
                    countryFlag: market.city.country.flagEmoji,
                    stateId: market.city.state.id,
                    stateName: market.city.state.name,
                    cityId: market.city.id,
                    cityName: market.city.name,
                    marketId: market.id,
                    marketName: market.name,
                    marketSlug: market.slug,
                    nativeCurrency: market.city.country.currencyCode,
                  });
                  setCurrency(market.city.country.currencyCode);
                }}
                className={isActive ? 'ma-btn-primary bg-gain text-obsidian' : 'ma-btn-primary'}
              >
                {isActive ? 'Active Market' : 'Select This Market'}
              </button>

              <button
                type="button"
                onClick={async () => {
                  if (!user) {
                    navigate('/auth');
                    return;
                  }
                  await toggleMarketFavorite(market.id);
                }}
                className="ma-btn-dark"
              >
                <Heart className={`h-4 w-4 ${isFav ? 'fill-loss text-loss' : ''}`} />
                {isFav ? 'Saved' : 'Save'}
              </button>

              {market.latitude !== null && market.longitude !== null && (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${market.latitude}&mlon=${market.longitude}#map=16/${market.latitude}/${market.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="ma-btn-dark"
                >
                  Map <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          <div className="ma-glass flex items-start gap-2.5 p-3.5 text-xs text-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-lavender" />
            <p>
              <strong className="text-white">Informational Directory Notice:</strong> Mobile Area is not an online marketplace. Public shop entries are informational references only.
            </p>
          </div>
        </div>
      </section>

      {/* Light Market Prices & Shops */}
      <section className="bg-pearl/60 py-12 dark:bg-obsidian">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="ma-card overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4 dark:border-white/10">
              <h2 className="text-lg font-semibold">
                Smartphone Prices in {market.name}
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Local currency: {market.city?.country?.currencyCode} · Display: {currency}
              </p>
            </div>

            {!market.marketPrices || market.marketPrices.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No smartphone price records yet"
                  description="No price entries have been recorded for this market yet."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left text-sm dark:divide-white/10">
                  <thead className="bg-pearl/70 text-[11px] font-semibold uppercase tracking-wider text-muted dark:bg-white/[0.03]">
                    <tr>
                      <th className="px-6 py-3">Smartphone</th>
                      <th className="px-6 py-3">Variant</th>
                      <th className="px-6 py-3">Market Price</th>
                      <th className="px-6 py-3">Change</th>
                      <th className="px-6 py-3">Category &amp; Status</th>
                      <th className="px-6 py-3">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                    {market.marketPrices.map((mp) => (
                      <tr key={mp.id} className="hover:bg-pearl/40 dark:hover:bg-white/[0.02]">
                        <td className="px-6 py-3.5">
                          <Link
                            to={`/smartphones/${mp.smartphone?.slug}`}
                            className="font-semibold hover:text-lavender-deep dark:hover:text-lavender"
                          >
                            {mp.smartphone?.brand?.name} {mp.smartphone?.model}
                          </Link>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-muted">{mp.variantLabel}</td>
                        <td className="px-6 py-3.5 tabular-nums">
                          <span className="font-bold">
                            {formatMoney(mp.displayPriceAmount, mp.displayCurrency)}
                          </span>
                          {mp.isConverted && (
                            <p className="text-[11px] text-amber-600 dark:text-amber-300">
                              Native: {formatMoney(mp.nativePriceAmount, mp.nativeCurrency)}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-3.5">
                          <PriceMovementPill percentageChange={mp.percentageChange} />
                        </td>
                        <td className="px-6 py-3.5">
                          <div className="flex flex-wrap gap-1">
                            <PriceCategoryBadge category={mp.priceCategory} />
                            <VerificationBadge status={mp.verificationStatus} />
                          </div>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-muted">
                          {formatDateTime(mp.collectedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Building2 className="h-5 w-5 text-lavender-deep dark:text-lavender" />
              Publicly Listed Shops in {market.name}
            </h2>

            {!market.shops || market.shops.length === 0 ? (
              <EmptyState
                title="No public shop directory entries listed"
                description="Only verified public directory entries are published here; private or unverified contact info is omitted."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {market.shops.map((shop) => (
                  <div key={shop.id} className="ma-card p-5">
                    <span className="ma-badge bg-pearl text-obsidian dark:bg-white/10 dark:text-lavender-soft">
                      {shop.category}
                    </span>
                    <h3 className="mt-2.5 text-base font-semibold">{shop.name}</h3>
                    {shop.floorOrUnit && (
                      <p className="mt-1 text-xs text-muted">Location: {shop.floorOrUnit}</p>
                    )}
                    {shop.publicAddress && (
                      <p className="mt-1 text-xs text-muted">{shop.publicAddress}</p>
                    )}
                    <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11px] text-muted dark:border-white/10">
                      Source: {shop.dataSourceName}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
