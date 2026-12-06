import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PriceMovementPill } from '../components/PriceBadge';
import { PriceTrendChart } from '../components/PriceTrendChart';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useMarket } from '../context/MarketContext';
import { useSocket } from '../context/SocketContext';
import { marketsApi, pricesApi, smartphonesApi } from '../services/api';
import type { MarketInsights, MobileMarket, PriceTrendResponse, Smartphone } from '../types';
import { formatMoney } from '../utils/formatters';

export function PriceTrendsPage() {
  const { region, currency } = useMarket();
  const { updateVersion } = useSocket();

  const [phones, setPhones] = useState<Smartphone[]>([]);
  const [markets, setMarkets] = useState<MobileMarket[]>([]);
  const [selectedPhoneId, setSelectedPhoneId] = useState<string>('');
  const [compareMarketIds, setCompareMarketIds] = useState<string[]>([]);
  const [range, setRange] = useState<'7d' | '30d' | '3m' | '6m' | '1y'>('30d');

  const [insights, setInsights] = useState<MarketInsights | null>(null);
  const [trendData, setTrendData] = useState<PriceTrendResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([smartphonesApi.list({ limit: 30, sort: 'trending' }), marketsApi.list()])
      .then(([pRes, mRes]) => {
        setPhones(pRes.data);
        setMarkets(mRes);
        if (!selectedPhoneId && pRes.data[0]) {
          setSelectedPhoneId(pRes.data[0].id);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const [insightsRes, trendsRes] = await Promise.all([
        pricesApi.insights({ marketId: region.marketId || undefined, currency }),
        pricesApi.trends({
          smartphoneId: selectedPhoneId || undefined,
          compareMarketIds: compareMarketIds.join(',') || undefined,
          range,
          currency,
        }),
      ]);
      setInsights(insightsRes);
      setTrendData(trendsRes);
    } catch (err) {
      setError((err as Error).message || 'Failed to load price analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPhoneId, compareMarketIds, range, region.marketId, currency, updateVersion]);

  const toggleMarketCompare = (id: string) => {
    setCompareMarketIds((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id].slice(-4)
    );
  };

  return (
    <div className="bg-white text-obsidian dark:bg-obsidian dark:text-white">
      {/* Dark Analytics Canvas */}
      <section className="ma-silk-bg pb-14 pt-10 text-white">
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lavender">
              Historical Price Intelligence
            </span>
            <h1 className="mt-2 flex items-center gap-2.5 text-3xl font-semibold tracking-tight sm:text-4xl">
              <TrendingUp className="h-7 w-7 text-lavender" />
              Price Trends &amp; Market Movements
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Compare price trajectories across international markets (demonstration dataset).
            </p>
          </div>

          <div className="ma-dark-card space-y-5 p-6">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Smartphone Model
                </label>
                <select
                  value={selectedPhoneId}
                  onChange={(e) => setSelectedPhoneId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-obsidian px-3.5 py-2.5 text-xs text-white focus:border-lavender focus:outline-none"
                >
                  {phones.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.brand?.name} {p.model}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-7">
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Compare Markets (up to 4)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {markets.slice(0, 8).map((mk) => {
                    const active = compareMarketIds.includes(mk.id);
                    return (
                      <button
                        key={mk.id}
                        type="button"
                        onClick={() => toggleMarketCompare(mk.id)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          active
                            ? 'border-lavender bg-lavender text-obsidian'
                            : 'border-white/15 bg-white/5 text-white/80 hover:border-lavender/50'
                        }`}
                      >
                        {mk.city?.country?.flagEmoji} {mk.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <PriceTrendChart
              data={trendData}
              range={range}
              onRangeChange={setRange}
              height={360}
              darkSurface
            />
          </div>
        </div>
      </section>

      {/* Clean Light Price Movement Breakdown */}
      <section className="bg-pearl/70 py-14 dark:bg-obsidian">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading && !insights ? (
            <LoadingState message="Analyzing regional price movements..." />
          ) : error ? (
            <ErrorState message={error} onRetry={loadAnalytics} />
          ) : (
            insights && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Drops (#42C98A) */}
                <div className="ma-card p-6">
                  <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3.5 text-base font-semibold dark:border-white/10">
                    <ArrowDownRight className="h-5 w-5 text-gain" />
                    Biggest Price Drops
                  </h2>
                  <div className="mt-3 divide-y divide-slate-100 dark:divide-white/10">
                    {insights.biggestDrops.map((item) => (
                      <Link
                        key={item.id}
                        to={`/smartphones/${item.smartphone?.slug}`}
                        className="flex items-center justify-between gap-2 py-3 hover:opacity-80"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {item.smartphone?.brand?.name} {item.smartphone?.model}
                          </p>
                          <p className="truncate text-xs text-muted">
                            {item.market?.name}, {item.market?.city?.name}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="tabular-nums text-xs font-bold">
                            {formatMoney(item.displayPriceAmount, item.displayCurrency)}
                          </p>
                          <PriceMovementPill percentageChange={item.percentageChange} />
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Increases (#F07878) */}
                <div className="ma-card p-6">
                  <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3.5 text-base font-semibold dark:border-white/10">
                    <ArrowUpRight className="h-5 w-5 text-loss" />
                    Biggest Price Increases
                  </h2>
                  <div className="mt-3 divide-y divide-slate-100 dark:divide-white/10">
                    {insights.biggestIncreases.map((item) => (
                      <Link
                        key={item.id}
                        to={`/smartphones/${item.smartphone?.slug}`}
                        className="flex items-center justify-between gap-2 py-3 hover:opacity-80"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {item.smartphone?.brand?.name} {item.smartphone?.model}
                          </p>
                          <p className="truncate text-xs text-muted">
                            {item.market?.name}, {item.market?.city?.name}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="tabular-nums text-xs font-bold">
                            {formatMoney(item.displayPriceAmount, item.displayCurrency)}
                          </p>
                          <PriceMovementPill percentageChange={item.percentageChange} />
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Stable */}
                <div className="ma-card p-6">
                  <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3.5 text-base font-semibold dark:border-white/10">
                    <Minus className="h-5 w-5 text-muted" />
                    Stable Market Prices
                  </h2>
                  <div className="mt-3 divide-y divide-slate-100 dark:divide-white/10">
                    {insights.stablePrices.map((item) => (
                      <Link
                        key={item.id}
                        to={`/smartphones/${item.smartphone?.slug}`}
                        className="flex items-center justify-between gap-2 py-3 hover:opacity-80"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {item.smartphone?.brand?.name} {item.smartphone?.model}
                          </p>
                          <p className="truncate text-xs text-muted">
                            {item.market?.name}, {item.market?.city?.name}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="tabular-nums text-xs font-bold">
                            {formatMoney(item.displayPriceAmount, item.displayCurrency)}
                          </p>
                          <PriceMovementPill percentageChange={item.percentageChange} />
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </section>
    </div>
  );
}
