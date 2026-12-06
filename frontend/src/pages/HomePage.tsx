import { useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Clock,
  Globe,
  MapPin,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PriceMovementPill } from '../components/PriceBadge';
import { PriceTrendChart } from '../components/PriceTrendChart';
import { SmartphoneCard } from '../components/SmartphoneCard';
import { CardGridSkeleton, ErrorState } from '../components/StateViews';
import { useMarket } from '../context/MarketContext';
import { useSocket } from '../context/SocketContext';
import { brandsApi, marketsApi, pricesApi, smartphonesApi } from '../services/api';
import type { Brand, MarketInsights, MobileMarket, PriceTrendResponse, Smartphone } from '../types';
import { formatDateTime, formatMoney } from '../utils/formatters';

const HERO_SWATCHES = ['#272523', '#A99AEF', '#D6C8FF', '#42C98A'];

export function HomePage() {
  const navigate = useNavigate();
  const { region, currency, openSelector, countries } = useMarket();
  const { updateVersion } = useSocket();

  const [heroSearch, setHeroSearch] = useState('');
  const [trendingPhones, setTrendingPhones] = useState<Smartphone[]>([]);
  const [latestLaunches, setLatestLaunches] = useState<Smartphone[]>([]);
  const [bestValuePhones, setBestValuePhones] = useState<Smartphone[]>([]);
  const [popularBrands, setPopularBrands] = useState<Brand[]>([]);
  const [popularMarkets, setPopularMarkets] = useState<MobileMarket[]>([]);
  const [insights, setInsights] = useState<MarketInsights | null>(null);
  const [trendData, setTrendData] = useState<PriceTrendResponse | null>(null);
  const [trendRange, setTrendRange] = useState<'7d' | '30d' | '3m' | '6m' | '1y'>('30d');
  const [selectedTrendPhoneId, setSelectedTrendPhoneId] = useState<string>('');
  const [heroIndex, setHeroIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHomepage = async () => {
    try {
      setLoading(true);
      setError(null);
      const marketId = region.marketId || undefined;

      const [trendingRes, latestRes, valueRes, brandsRes, marketsRes, insightsRes] =
        await Promise.all([
          smartphonesApi.list({ trending: true, limit: 6, marketId, currency }),
          smartphonesApi.list({ latest: true, limit: 4, marketId, currency }),
          smartphonesApi.list({ sort: 'price_asc', limit: 4, marketId, currency }),
          brandsApi.list({ popular: true }),
          marketsApi.list({ popular: true }),
          pricesApi.insights({ marketId, currency }),
        ]);

      setTrendingPhones(trendingRes.data);
      setLatestLaunches(latestRes.data);
      setBestValuePhones(valueRes.data);
      setPopularBrands(brandsRes.slice(0, 8));
      setPopularMarkets(marketsRes.slice(0, 6));
      setInsights(insightsRes);

      const defaultPhoneId = selectedTrendPhoneId || trendingRes.data[0]?.id;
      if (defaultPhoneId) {
        if (!selectedTrendPhoneId) setSelectedTrendPhoneId(defaultPhoneId);
        const trends = await pricesApi.trends({
          smartphoneId: defaultPhoneId,
          range: trendRange,
          currency,
        });
        setTrendData(trends);
      }
    } catch (err) {
      setError((err as Error).message || 'Failed to load Mobile Area data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomepage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [region.marketId, currency, updateVersion]);

  useEffect(() => {
    if (!selectedTrendPhoneId) return;
    pricesApi
      .trends({ smartphoneId: selectedTrendPhoneId, range: trendRange, currency })
      .then(setTrendData)
      .catch(() => {});
  }, [selectedTrendPhoneId, trendRange, currency]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroSearch.trim()) return;
    navigate(`/search?q=${encodeURIComponent(heroSearch.trim())}`);
  };

  const featuredHeroPhones = trendingPhones.slice(0, 4);
  const heroPhone = featuredHeroPhones[heroIndex] || featuredHeroPhones[0] || null;
  const discoverPrimary = trendingPhones[1] || trendingPhones[0] || null;
  const discoverTall = latestLaunches[0] || trendingPhones[2] || null;
  const discoverValue = bestValuePhones[0] || trendingPhones[3] || null;
  const discoverFlagship = trendingPhones[2] || latestLaunches[1] || null;

  return (
    <div className="bg-white text-obsidian dark:bg-obsidian dark:text-white">
      {/* 1. CINEMATIC DARK HERO (with overlapping studio smartphone) */}
      <section className="ma-silk-bg relative overflow-visible pb-24 pt-8 text-white sm:pb-32 sm:pt-12">
        {/* Atmospheric orbital silk curves */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-50"
          viewBox="0 0 1440 720"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="silkCurve1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A99AEF" stopOpacity="0.4" />
              <stop offset="50%" stopColor="#D6C8FF" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#08090D" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M -60 440 C 280 240, 560 560, 920 260 C 1180 40, 1340 160, 1500 90"
            stroke="url(#silkCurve1)"
            strokeWidth="2.2"
            fill="none"
          />
          <path
            d="M 120 620 C 440 360, 820 640, 1140 310 C 1320 120, 1420 220, 1520 180"
            stroke="url(#silkCurve1)"
            strokeWidth="1.4"
            fill="none"
          />
          <ellipse cx="960" cy="240" rx="340" ry="180" fill="url(#silkCurve1)" opacity="0.25" />
        </svg>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Left Editorial Headline */}
            <div className="animate-reveal-up lg:col-span-5">
              <button
                type="button"
                onClick={openSelector}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-lavender-soft backdrop-blur-md transition-colors hover:border-lavender/50 hover:bg-white/10"
              >
                <MapPin className="h-3.5 w-3.5 text-lavender" />
                <span>
                  {region.marketName
                    ? `${region.countryFlag || ''} ${region.marketName}, ${region.cityName}`
                    : 'Global Market Index'}
                </span>
                <span className="text-muted">· {currency}</span>
              </button>

              <h1 className="mt-6 text-4xl font-semibold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
                Discover the Future of Mobile.
              </h1>

              <p className="mt-5 max-w-md text-sm leading-relaxed text-muted sm:text-base">
                Explore smartphones, discover regional prices, and experience the world of mobile technology.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a href="#discover" className="ma-btn-dark px-6 py-3 text-sm">
                  Discover
                </a>
                <Link
                  to="/markets"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-lavender-soft transition-colors hover:text-white"
                >
                  Explore Markets <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Compact Search Bar */}
              <form onSubmit={handleHeroSearch} className="mt-7 max-w-md">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-muted" />
                  <input
                    type="search"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Search smartphone, chipset, or mobile market..."
                    className="w-full rounded-full border border-white/15 bg-white/5 py-2.5 pl-10 pr-24 text-xs text-white placeholder:text-muted backdrop-blur-md focus:border-lavender focus:bg-white/10 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="absolute right-1.5 top-1.5 rounded-full bg-lavender px-3.5 py-1 text-xs font-semibold text-obsidian transition-colors hover:bg-lavender-soft"
                  >
                    Search
                  </button>
                </div>
              </form>

              {/* Bottom Spec Callouts (Matching reference layout) */}
              {heroPhone && (
                <div className="mt-10 flex flex-wrap gap-8 border-t border-white/10 pt-5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                      Memory &amp; Chip
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {heroPhone.specifications?.ram || 'Flagship RAM'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                      Display
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {heroPhone.specifications?.screenSize || 'OLED'}{' '}
                      {heroPhone.specifications?.refreshRate?.split(' ')[0] || ''}
                    </p>
                  </div>
                  {heroPhone.startingPrice && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                        Market Price
                      </p>
                      <p className="mt-1 tabular-nums text-sm font-semibold text-lavender-soft">
                        {formatMoney(
                          heroPhone.startingPrice.displayPriceAmount,
                          heroPhone.startingPrice.displayCurrency
                        )}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Center & Right Overlapping Studio Smartphone Showcase */}
            <div className="relative lg:col-span-7">
              {heroPhone && (
                <div className="relative flex flex-col items-center">
                  {/* Top-Right Featured Model Editorial Callout */}
                  <div className="mb-4 self-end text-right lg:mb-0 lg:max-w-xs">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lavender">
                      {heroPhone.brand?.name}
                    </p>
                    <Link
                      to={`/smartphones/${heroPhone.slug}`}
                      className="mt-1 block text-xl font-semibold text-white hover:text-lavender-soft"
                    >
                      {heroPhone.model}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                      {heroPhone.summary}
                    </p>
                  </div>

                  {/* Overlapping Large Smartphone Studio Render */}
                  <div className="relative z-20 -mb-28 mt-2 flex w-full justify-center sm:-mb-36 lg:-mb-44">
                    <Link
                      to={`/smartphones/${heroPhone.slug}`}
                      className="group relative block animate-hero-in"
                    >
                      <img
                        key={heroPhone.id}
                        src={heroPhone.primaryImageUrl || '/phones/iphone-16-pro-max.svg'}
                        alt={`${heroPhone.brand?.name} ${heroPhone.model}`}
                        className="animate-ambient-float h-72 w-72 object-contain drop-shadow-[0_32px_48px_rgba(8,9,13,0.75)] transition-transform duration-500 group-hover:scale-[1.03] sm:h-96 sm:w-96 lg:h-[430px] lg:w-[430px]"
                      />
                    </Link>

                    {/* Floating Frosted-Glass Featured Device Switcher (mirroring reference image's "SWITCH COLOR" glass card) */}
                    {featuredHeroPhones.length > 1 && (
                      <div className="ma-glass absolute bottom-20 left-2 z-30 hidden p-3.5 sm:block lg:left-6 lg:bottom-28">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                          Switch Featured
                        </p>
                        <div className="mt-2.5 flex items-center gap-2">
                          {featuredHeroPhones.map((item, idx) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setHeroIndex(idx)}
                              title={`${item.brand?.name} ${item.model}`}
                              className={`flex h-7 w-7 items-center justify-center rounded-full border transition-all ${
                                heroIndex === idx
                                  ? 'scale-110 border-white ring-2 ring-lavender/50'
                                  : 'border-white/25 opacity-70 hover:opacity-100'
                              }`}
                              style={{ backgroundColor: HERO_SWATCHES[idx % HERO_SWATCHES.length] }}
                            >
                              {heroIndex === idx && (
                                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <ErrorState message={error} onRetry={loadHomepage} />
        </div>
      )}

      {/* 2. LIGHT DISCOVER SECTION (Asymmetric Bento Layout matching reference image) */}
      <section
        id="discover"
        className="relative z-10 bg-white pb-20 pt-28 text-obsidian sm:pt-36 lg:pt-44 dark:bg-obsidian dark:text-white"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Discover</h2>
              <p className="mt-1.5 text-sm text-muted">
                Featured smartphones, latest launches, popular flagships, and best-value picks.
              </p>
            </div>
            <Link
              to="/smartphones"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-obsidian transition-colors hover:text-lavender-deep dark:text-lavender-soft"
            >
              All Smartphones <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <CardGridSkeleton count={4} />
          ) : (
            <div className="space-y-6">
              {/* Row 1: Wide Dark Card (8 cols) + Tall Atmospheric Card (4 cols) */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {discoverPrimary && (
                  <Link
                    to={`/smartphones/${discoverPrimary.slug}`}
                    className="ma-dark-card group relative flex flex-col justify-between overflow-hidden p-7 sm:p-9 lg:col-span-8 lg:min-h-[380px]"
                  >
                    <div className="pointer-events-none absolute -right-12 -top-12 h-72 w-72 rounded-full bg-lavender/15 blur-3xl transition-opacity group-hover:opacity-90" />
                    <div className="relative z-10 max-w-md">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lavender">
                        Featured Flagship · {discoverPrimary.brand?.name}
                      </span>
                      <h3 className="mt-2 text-2xl font-semibold leading-tight text-white sm:text-3xl">
                        {discoverPrimary.model}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">
                        {[
                          discoverPrimary.specifications?.mainCamera?.split(',')[0],
                          discoverPrimary.specifications?.processor?.split('(')[0],
                          discoverPrimary.specifications?.batteryCapacity,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      {discoverPrimary.startingPrice && (
                        <div className="mt-4 inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5">
                          <span className="tabular-nums text-sm font-bold text-white">
                            {formatMoney(
                              discoverPrimary.startingPrice.displayPriceAmount,
                              discoverPrimary.startingPrice.displayCurrency
                            )}
                          </span>
                          <PriceMovementPill
                            percentageChange={discoverPrimary.startingPrice.percentageChange}
                          />
                        </div>
                      )}
                    </div>

                    <div className="relative mt-4 flex items-end justify-end lg:mt-0">
                      <img
                        src={discoverPrimary.primaryImageUrl || '/phones/galaxy-s24-ultra.svg'}
                        alt={discoverPrimary.model}
                        className="h-56 w-56 object-contain transition-transform duration-500 group-hover:scale-105 sm:h-64 sm:w-64 lg:-mb-8 lg:mr-4"
                      />
                    </div>
                  </Link>
                )}

                {discoverTall && (
                  <Link
                    to={`/smartphones/${discoverTall.slug}`}
                    className="group relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-charcoal via-[#1d1936] to-[#342a63] p-7 text-white shadow-cinematic transition-all duration-300 hover:-translate-y-1 lg:col-span-4"
                  >
                    <div className="flex justify-end">
                      <img
                        src={discoverTall.primaryImageUrl || '/phones/pixel-9-pro.svg'}
                        alt={discoverTall.model}
                        className="h-48 w-48 object-contain transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-lavender-soft">
                        Latest Launch
                      </span>
                      <h3 className="mt-1.5 text-2xl font-semibold leading-snug text-white">
                        {discoverTall.brand?.name} {discoverTall.model}
                      </h3>
                      <p className="mt-1.5 text-xs text-white/75">
                        {discoverTall.specifications?.displayTechnology?.split(',')[0]} ·{' '}
                        {discoverTall.specifications?.ram}
                      </p>
                    </div>
                  </Link>
                )}
              </div>

              {/* Row 2: Narrow Pearl Card (5 cols) + Wide Pearl Card (7 cols) */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {discoverValue && (
                  <Link
                    to={`/smartphones/${discoverValue.slug}`}
                    className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-pearl p-7 transition-all duration-300 hover:-translate-y-1 hover:border-lavender/60 lg:col-span-5 dark:border-white/10 dark:bg-charcoal"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-lavender-deep dark:text-lavender">
                        <Sparkles className="h-3 w-3" /> Best Value
                      </span>
                      <h3 className="mt-2 text-2xl font-semibold">
                        {discoverValue.brand?.name} {discoverValue.model}
                      </h3>
                      {discoverValue.startingPrice && (
                        <p className="mt-1 tabular-nums text-sm font-bold text-lavender-deep dark:text-lavender-soft">
                          Starting{' '}
                          {formatMoney(
                            discoverValue.startingPrice.displayPriceAmount,
                            discoverValue.startingPrice.displayCurrency
                          )}
                        </p>
                      )}
                    </div>
                    <div className="mt-4 flex justify-center">
                      <img
                        src={discoverValue.primaryImageUrl || '/phones/nothing-phone-2a.svg'}
                        alt={discoverValue.model}
                        className="h-52 w-52 object-contain transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  </Link>
                )}

                {discoverFlagship && (
                  <Link
                    to={`/smartphones/${discoverFlagship.slug}`}
                    className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-pearl p-7 transition-all duration-300 hover:-translate-y-1 hover:border-lavender/60 sm:flex-row sm:items-center lg:col-span-7 dark:border-white/10 dark:bg-charcoal"
                  >
                    <div className="max-w-xs">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                        Popular Device
                      </span>
                      <h3 className="mt-2 text-2xl font-semibold">
                        {discoverFlagship.brand?.name} {discoverFlagship.model}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-muted">
                        {discoverFlagship.summary}
                      </p>
                      {discoverFlagship.startingPrice && (
                        <div className="mt-4 flex items-center gap-2">
                          <span className="tabular-nums text-base font-bold">
                            {formatMoney(
                              discoverFlagship.startingPrice.displayPriceAmount,
                              discoverFlagship.startingPrice.displayCurrency
                            )}
                          </span>
                          <PriceMovementPill
                            percentageChange={discoverFlagship.startingPrice.percentageChange}
                          />
                        </div>
                      )}
                    </div>
                    <div className="mt-4 flex shrink-0 justify-center sm:mt-0">
                      <img
                        src={discoverFlagship.primaryImageUrl || '/phones/pixel-9-pro.svg'}
                        alt={discoverFlagship.model}
                        className="h-56 w-56 object-contain transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  </Link>
                )}
              </div>

              {/* Clean 4-card Discovery Row */}
              <div className="pt-6">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="text-xl font-semibold tracking-tight">Latest Launches</h3>
                  <Link
                    to="/smartphones?sort=newest"
                    className="text-xs font-semibold text-lavender-deep hover:underline dark:text-lavender-soft"
                  >
                    Explore catalog →
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {latestLaunches.map((phone) => (
                    <SmartphoneCard key={phone.id} smartphone={phone} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. DARK MARKET INSIGHTS SECTION (#08090D) */}
      {insights && (
        <section className="bg-obsidian py-20 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lavender">
                  Real-Time Market Intelligence
                </span>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight">Market Insights</h2>
                <p className="mt-1 text-sm text-muted">
                  Price drops, surges, and recent market updates{' '}
                  {region.marketName ? `in ${region.marketName}` : 'globally'} (demonstration dataset).
                </p>
              </div>
              <div className="flex items-center gap-4">
                {insights.lastSuccessfulUpdateAt && (
                  <span className="text-xs text-muted">
                    Synced {formatDateTime(insights.lastSuccessfulUpdateAt)}
                  </span>
                )}
                <Link
                  to="/trends"
                  className="ma-btn-dark px-4 py-2 text-xs"
                >
                  Analytics <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Biggest Price Drops (#42C98A) */}
              <div className="ma-dark-card p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <ArrowDownRight className="h-4 w-4 text-gain" />
                    Biggest Price Drops
                  </h3>
                  <span className="text-[11px] font-semibold text-gain">Lowered</span>
                </div>
                <div className="mt-3 divide-y divide-white/10">
                  {insights.biggestDrops.slice(0, 4).map((item) => (
                    <Link
                      key={item.id}
                      to={`/smartphones/${item.smartphone?.slug}`}
                      className="flex items-center justify-between gap-3 py-3 transition-opacity hover:opacity-80"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {item.smartphone?.brand?.name} {item.smartphone?.model}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {item.market?.name}, {item.market?.city?.name}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="tabular-nums text-xs font-bold text-white">
                          {formatMoney(item.displayPriceAmount, item.displayCurrency)}
                        </p>
                        <PriceMovementPill percentageChange={item.percentageChange} />
                      </div>
                    </Link>
                  ))}
                  {insights.biggestDrops.length === 0 && (
                    <p className="py-6 text-center text-xs text-muted">No price drops in this market.</p>
                  )}
                </div>
              </div>

              {/* Biggest Price Increases (#F07878) */}
              <div className="ma-dark-card p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <ArrowUpRight className="h-4 w-4 text-loss" />
                    Biggest Price Increases
                  </h3>
                  <span className="text-[11px] font-semibold text-loss">Elevated</span>
                </div>
                <div className="mt-3 divide-y divide-white/10">
                  {insights.biggestIncreases.slice(0, 4).map((item) => (
                    <Link
                      key={item.id}
                      to={`/smartphones/${item.smartphone?.slug}`}
                      className="flex items-center justify-between gap-3 py-3 transition-opacity hover:opacity-80"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {item.smartphone?.brand?.name} {item.smartphone?.model}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {item.market?.name}, {item.market?.city?.name}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="tabular-nums text-xs font-bold text-white">
                          {formatMoney(item.displayPriceAmount, item.displayCurrency)}
                        </p>
                        <PriceMovementPill percentageChange={item.percentageChange} />
                      </div>
                    </Link>
                  ))}
                  {insights.biggestIncreases.length === 0 && (
                    <p className="py-6 text-center text-xs text-muted">No price increases in this market.</p>
                  )}
                </div>
              </div>

              {/* Recently Updated */}
              <div className="ma-dark-card p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <Clock className="h-4 w-4 text-lavender" />
                    Recently Updated Prices
                  </h3>
                  <span className="text-[11px] text-lavender-soft">Live Feed</span>
                </div>
                <div className="mt-3 divide-y divide-white/10">
                  {insights.recentlyUpdated.slice(0, 4).map((item) => (
                    <Link
                      key={item.id}
                      to={`/smartphones/${item.smartphone?.slug}`}
                      className="flex items-center justify-between gap-3 py-3 transition-opacity hover:opacity-80"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {item.smartphone?.brand?.name} {item.smartphone?.model}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {item.market?.name} · {item.variantLabel}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="tabular-nums text-xs font-bold text-white">
                          {formatMoney(item.displayPriceAmount, item.displayCurrency)}
                        </p>
                        <p className="text-[10px] text-muted">
                          {new Date(item.collectedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. LIGHT GLOBAL MARKETS & BRAND EXPLORATION (#F5F5F7) */}
      <section className="bg-pearl py-20 text-obsidian dark:bg-charcoal/50 dark:text-white">
        <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
          {/* Explore Global Markets */}
          <div>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-lavender-deep dark:text-lavender">
                  <Globe className="h-3.5 w-3.5" /> {countries.length} Countries
                </span>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                  Explore Global Markets
                </h2>
              </div>
              <Link
                to="/markets"
                className="text-xs font-semibold uppercase tracking-[0.12em] hover:text-lavender-deep dark:text-lavender-soft"
              >
                Full Directory →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {popularMarkets.map((market) => (
                <Link
                  key={market.id}
                  to={`/markets/${market.slug}`}
                  className="ma-card-hover flex flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="ma-badge bg-pearl text-obsidian dark:bg-white/10 dark:text-white">
                        {market.city?.country?.flagEmoji} {market.city?.country?.name}
                      </span>
                      <span className="text-xs font-semibold text-muted">
                        {market.city?.country?.currencyCode}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-semibold">{market.name}</h3>
                    <p className="text-xs text-muted">
                      {market.city?.name}, {market.city?.state?.name}
                    </p>
                    <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-muted">
                      {market.description}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs dark:border-white/10">
                    <span className="text-muted">{market._count?.marketPrices ?? 0} tracked devices</span>
                    <span className="font-semibold text-lavender-deep dark:text-lavender-soft">
                      Discover →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Popular Brands */}
          <div>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl font-semibold tracking-tight">Popular Brands</h2>
                <p className="mt-1 text-sm text-muted">
                  18 international manufacturers from Cupertino to Seoul and London.
                </p>
              </div>
              <Link
                to="/brands"
                className="text-xs font-semibold uppercase tracking-[0.12em] hover:text-lavender-deep dark:text-lavender-soft"
              >
                All 18 Brands →
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
              {popularBrands.map((brand) => (
                <Link
                  key={brand.id}
                  to={`/brands/${brand.slug}`}
                  className="ma-card-hover flex flex-col items-center p-4 text-center"
                >
                  <img
                    src={brand.logoUrl || `/brands/${brand.slug}.svg`}
                    alt={brand.name}
                    className="h-11 w-11 rounded-2xl shadow-sm"
                  />
                  <span className="mt-3 text-sm font-semibold">{brand.name}</span>
                  <span className="text-[11px] text-muted">
                    {brand._count?.smartphones ?? 0} models
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. DARK INTERACTIVE MARKET PRICE TRENDS SECTION */}
      <section className="bg-obsidian py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="ma-dark-card p-6 sm:p-8">
            <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="flex items-center gap-2 text-2xl font-semibold">
                  <TrendingUp className="h-5 w-5 text-lavender" />
                  Market Price Trends
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Compare historical regional price movements (demonstration price history records).
                </p>
              </div>

              {trendingPhones.length > 0 && (
                <select
                  aria-label="Select smartphone for trend chart"
                  value={selectedTrendPhoneId}
                  onChange={(e) => setSelectedTrendPhoneId(e.target.value)}
                  className="rounded-full border border-white/15 bg-obsidian px-4 py-2 text-xs font-medium text-white focus:border-lavender focus:outline-none sm:w-64"
                >
                  {trendingPhones.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.brand?.name} {p.model}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <PriceTrendChart
              data={trendData}
              range={trendRange}
              onRangeChange={setTrendRange}
              height={340}
              darkSurface
            />
          </div>
        </div>
      </section>
    </div>
  );
}
