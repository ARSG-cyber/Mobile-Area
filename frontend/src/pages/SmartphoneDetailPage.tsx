import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BatteryCharging,
  Camera,
  Check,
  Cpu,
  GitCompare,
  Heart,
  Info,
  MapPin,
  Monitor,
  Smartphone as SmartphoneIcon,
  TrendingUp,
  Wifi,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  PriceCategoryBadge,
  PriceMovementPill,
  VerificationBadge,
} from '../components/PriceBadge';
import { PriceTrendChart } from '../components/PriceTrendChart';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import { useSocket } from '../context/SocketContext';
import { pricesApi, smartphonesApi } from '../services/api';
import type { PriceTrendResponse, Smartphone } from '../types';
import { formatDateTime, formatMoney, formatShortDate } from '../utils/formatters';

function SpecRow({ label, value }: { label: string; value: string | null | undefined }) {
  const display = value && value.trim().length > 0 ? value : 'Not available';
  return (
    <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center sm:gap-4">
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd
        className={`text-sm sm:text-right ${
          display === 'Not available'
            ? 'italic text-slate-400 dark:text-muted/60'
            : 'font-medium text-obsidian dark:text-white'
        }`}
      >
        {display}
      </dd>
    </div>
  );
}

export function SmartphoneDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { region, currency, openSelector, compareIds, toggleCompareId } = useMarket();
  const { user, favoriteSmartphoneIds, toggleSmartphoneFavorite } = useAuth();
  const { socket, updateVersion } = useSocket();

  const [phone, setPhone] = useState<Smartphone | null>(null);
  const [trendData, setTrendData] = useState<PriceTrendResponse | null>(null);
  const [trendRange, setTrendRange] = useState<'7d' | '30d' | '3m' | '6m' | '1y'>('30d');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = async () => {
    if (!slug) return;
    try {
      setLoading(true);
      setError(null);
      const data = await smartphonesApi.get(slug, {
        marketId: region.marketId || undefined,
        currency,
      });
      setPhone(data);
      setActiveImageIndex(0);

      const trends = await pricesApi.trends({
        smartphoneId: data.id,
        range: trendRange,
        currency,
      });
      setTrendData(trends);
    } catch (err) {
      setError((err as Error).message || 'Failed to load smartphone details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, region.marketId, currency, updateVersion]);

  useEffect(() => {
    if (!phone?.id) return;
    pricesApi
      .trends({ smartphoneId: phone.id, range: trendRange, currency })
      .then(setTrendData)
      .catch(() => {});
  }, [phone?.id, trendRange, currency]);

  useEffect(() => {
    if (!socket || !phone?.id) return;
    socket.emit('join:smartphone', phone.id);
    return () => {
      socket.emit('leave:smartphone', phone.id);
    };
  }, [socket, phone?.id]);

  if (loading) return <LoadingState message="Loading smartphone studio profile..." />;
  if (error || !phone) return <ErrorState message={error || 'Smartphone not found'} onRetry={loadDetail} />;

  const specs = phone.specifications;
  const selectedMarketPrice = phone.selectedMarketPrices?.[0] || phone.marketPrices?.[0] || null;
  const isFav = favoriteSmartphoneIds.has(phone.id);
  const isCompared = compareIds.includes(phone.id);

  const gallery =
    phone.images && phone.images.length > 0
      ? phone.images.map((img) => img.imageUrl)
      : [phone.primaryImageUrl || '/phones/galaxy-s24-ultra.svg'];

  return (
    <div className="bg-white text-obsidian dark:bg-obsidian dark:text-white">
      {/* 1. CINEMATIC DARK PRODUCT HERO */}
      <section className="ma-silk-bg pb-16 pt-8 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/smartphones"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Smartphones
          </Link>

          <div className="mt-6 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Large Studio Gallery */}
            <div className="flex flex-col items-center lg:col-span-6">
              <div className="relative flex h-80 w-full items-center justify-center rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:h-96">
                <img
                  src={gallery[activeImageIndex] || phone.primaryImageUrl || '/phones/galaxy-s24-ultra.svg'}
                  alt={`${phone.brand?.name} ${phone.model}`}
                  className="animate-hero-in h-72 w-72 object-contain sm:h-80 sm:w-80"
                />
              </div>

              {gallery.length > 1 && (
                <div className="mt-4 flex gap-2">
                  {gallery.map((src, idx) => (
                    <button
                      key={src + idx}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      className={`rounded-xl border p-1.5 transition-all ${
                        activeImageIndex === idx
                          ? 'border-lavender bg-white/10'
                          : 'border-white/10 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={src} alt="" className="h-10 w-10 object-contain" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Editorial Title, Starting Price, & Actions */}
            <div className="space-y-6 lg:col-span-6">
              <div>
                <Link
                  to={`/brands/${phone.brand?.slug}`}
                  className="text-xs font-semibold uppercase tracking-[0.18em] text-lavender hover:underline"
                >
                  {phone.brand?.name}
                </Link>
                <h1 className="mt-2 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                  {phone.model}
                </h1>
                {phone.summary && (
                  <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                    {phone.summary}
                  </p>
                )}
              </div>

              {/* Starting Price Card */}
              <div className="ma-glass p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-lavender-soft">
                    <MapPin className="h-3.5 w-3.5 text-lavender" />
                    {region.marketName
                      ? `${region.marketName}, ${region.cityName}`
                      : 'Global Market Reference'}
                  </span>
                  <button
                    type="button"
                    onClick={openSelector}
                    className="text-xs font-semibold text-lavender hover:underline"
                  >
                    Change Market
                  </button>
                </div>

                {selectedMarketPrice ? (
                  <div className="mt-3.5 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-muted">
                        Current Estimated Price ({selectedMarketPrice.variantLabel})
                      </p>
                      <div className="mt-1 flex items-center gap-2.5">
                        <span className="tabular-nums text-3xl font-bold text-white">
                          {formatMoney(
                            selectedMarketPrice.displayPriceAmount,
                            selectedMarketPrice.displayCurrency
                          )}
                        </span>
                        <PriceMovementPill percentageChange={selectedMarketPrice.percentageChange} />
                      </div>
                      {selectedMarketPrice.isConverted && (
                        <p className="mt-1 text-[11px] text-amber-300">
                          Converted from native{' '}
                          {formatMoney(
                            selectedMarketPrice.nativePriceAmount,
                            selectedMarketPrice.nativeCurrency
                          )}
                        </p>
                      )}
                    </div>

                    <div className="text-right text-xs text-muted">
                      <p>
                        Previous:{' '}
                        <span className="tabular-nums text-white">
                          {selectedMarketPrice.previousDisplayPriceAmount !== null
                            ? formatMoney(
                                selectedMarketPrice.previousDisplayPriceAmount,
                                selectedMarketPrice.displayCurrency
                              )
                            : 'N/A'}
                        </span>
                      </p>
                      <p className="mt-1">
                        Updated: {formatDateTime(selectedMarketPrice.collectedAt)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-muted">
                    No price recorded in this market yet. See international markets below.
                  </p>
                )}
              </div>

              {/* Action Buttons: Compare, Add to Favourites, Track Price */}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => toggleCompareId(phone.id)}
                  className={isCompared ? 'ma-btn-primary text-xs' : 'ma-btn-dark text-xs'}
                >
                  {isCompared ? <Check className="h-4 w-4" /> : <GitCompare className="h-4 w-4" />}
                  {isCompared ? 'Added to Compare' : 'Compare'}
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    if (!user) {
                      navigate('/auth');
                      return;
                    }
                    await toggleSmartphoneFavorite(phone.id);
                  }}
                  className="ma-btn-dark text-xs"
                >
                  <Heart className={`h-4 w-4 ${isFav ? 'fill-loss text-loss' : ''}`} />
                  {isFav ? 'Saved in Favourites' : 'Add to Favourites'}
                </button>

                <a href="#price-tracking" className="ma-btn-dark text-xs">
                  <TrendingUp className="h-4 w-4 text-lavender" />
                  Track Price
                </a>
              </div>

              {/* Highlighted Core Specs Strip */}
              <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
                {[
                  { label: 'Display', value: specs?.screenSize },
                  { label: 'Processor', value: specs?.processor?.split('(')[0] },
                  { label: 'Main Camera', value: specs?.mainCamera?.split(',')[0] },
                  { label: 'Battery', value: specs?.batteryCapacity },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                      {item.label}
                    </p>
                    <p className="mt-1 truncate text-xs font-semibold text-white">
                      {item.value || 'Not available'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CLEAN WHITE SPECIFICATIONS & REGIONAL PRICING */}
      <section className="bg-white py-16 text-obsidian dark:bg-charcoal/40 dark:text-white">
        <div className="mx-auto max-w-7xl space-y-14 px-4 sm:px-6 lg:px-8">
          {/* Organized Specifications */}
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">Technical Specifications</h2>
            <p className="mt-1 text-sm text-muted">
              Verified hardware architecture across Display, Performance, Camera, Battery, Connectivity, and Design.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="ma-card p-6">
                <h3 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-xs font-bold uppercase tracking-[0.14em] text-obsidian dark:border-white/10 dark:text-lavender-soft">
                  <Monitor className="h-4 w-4 text-lavender-deep dark:text-lavender" />
                  Display
                </h3>
                <dl className="divide-y divide-slate-100 dark:divide-white/10">
                  <SpecRow label="Screen Size" value={specs?.screenSize} />
                  <SpecRow label="Display Technology" value={specs?.displayTechnology} />
                  <SpecRow label="Resolution" value={specs?.resolution} />
                  <SpecRow label="Refresh Rate" value={specs?.refreshRate} />
                  <SpecRow label="Screen Protection" value={specs?.screenProtection} />
                </dl>
              </div>

              <div className="ma-card p-6">
                <h3 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-xs font-bold uppercase tracking-[0.14em] text-obsidian dark:border-white/10 dark:text-lavender-soft">
                  <Cpu className="h-4 w-4 text-lavender-deep dark:text-lavender" />
                  Performance
                </h3>
                <dl className="divide-y divide-slate-100 dark:divide-white/10">
                  <SpecRow label="Processor" value={specs?.processor} />
                  <SpecRow label="Chipset" value={specs?.chipset} />
                  <SpecRow label="CPU" value={specs?.cpu} />
                  <SpecRow label="GPU" value={specs?.gpu} />
                  <SpecRow label="RAM" value={specs?.ram} />
                  <SpecRow label="Internal Storage" value={specs?.storage} />
                  <SpecRow label="Expandable Storage" value={specs?.expandableStorage} />
                </dl>
              </div>

              <div className="ma-card p-6">
                <h3 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-xs font-bold uppercase tracking-[0.14em] text-obsidian dark:border-white/10 dark:text-lavender-soft">
                  <Camera className="h-4 w-4 text-lavender-deep dark:text-lavender" />
                  Camera
                </h3>
                <dl className="divide-y divide-slate-100 dark:divide-white/10">
                  <SpecRow label="Main Camera" value={specs?.mainCamera} />
                  <SpecRow label="Ultra-Wide Camera" value={specs?.ultraWideCamera} />
                  <SpecRow label="Telephoto Camera" value={specs?.telephotoCamera} />
                  <SpecRow label="Front Camera" value={specs?.frontCamera} />
                  <SpecRow label="Video Recording" value={specs?.videoRecording} />
                </dl>
              </div>

              <div className="ma-card p-6">
                <h3 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-xs font-bold uppercase tracking-[0.14em] text-obsidian dark:border-white/10 dark:text-lavender-soft">
                  <BatteryCharging className="h-4 w-4 text-lavender-deep dark:text-lavender" />
                  Battery
                </h3>
                <dl className="divide-y divide-slate-100 dark:divide-white/10">
                  <SpecRow label="Capacity" value={specs?.batteryCapacity} />
                  <SpecRow label="Charging Speed" value={specs?.chargingSpeed} />
                  <SpecRow label="Wireless Charging" value={specs?.wirelessCharging} />
                </dl>
              </div>

              <div className="ma-card p-6">
                <h3 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-xs font-bold uppercase tracking-[0.14em] text-obsidian dark:border-white/10 dark:text-lavender-soft">
                  <Wifi className="h-4 w-4 text-lavender-deep dark:text-lavender" />
                  Connectivity
                </h3>
                <dl className="divide-y divide-slate-100 dark:divide-white/10">
                  <SpecRow label="Network Technology" value={specs?.networkTechnology} />
                  <SpecRow label="SIM Information" value={specs?.simInfo} />
                  <SpecRow label="Wireless & Ports" value={specs?.connectivity} />
                  <SpecRow label="Operating System" value={specs?.operatingSystem} />
                </dl>
              </div>

              <div className="ma-card p-6">
                <h3 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-xs font-bold uppercase tracking-[0.14em] text-obsidian dark:border-white/10 dark:text-lavender-soft">
                  <SmartphoneIcon className="h-4 w-4 text-lavender-deep dark:text-lavender" />
                  Design &amp; Security
                </h3>
                <dl className="divide-y divide-slate-100 dark:divide-white/10">
                  <SpecRow label="Dimensions" value={specs?.dimensions} />
                  <SpecRow label="Weight" value={specs?.weight} />
                  <SpecRow label="Colours" value={specs?.colours} />
                  <SpecRow label="Water Resistance" value={specs?.waterResistance} />
                  <SpecRow label="Fingerprint" value={specs?.fingerprint} />
                  <SpecRow label="Face Unlock" value={specs?.faceUnlock} />
                  <SpecRow label="Release Date" value={formatShortDate(phone.releaseDate)} />
                </dl>
              </div>
            </div>
          </div>

          {/* Regional Market Prices Table */}
          <div id="regional-prices" className="ma-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5 dark:border-white/10">
              <div>
                <h2 className="text-xl font-semibold">International Market Prices</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Native regional prices compared across markets. Converted estimates are clearly marked.
                </p>
              </div>
              <span className="ma-badge bg-pearl text-obsidian dark:bg-white/10 dark:text-lavender-soft">
                <Info className="h-3 w-3" /> Display: {currency}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-left text-sm dark:divide-white/10">
                <thead className="bg-pearl/70 text-[11px] font-semibold uppercase tracking-wider text-muted dark:bg-white/[0.03]">
                  <tr>
                    <th className="px-6 py-3.5">Market &amp; City</th>
                    <th className="px-6 py-3.5">Native Price</th>
                    <th className="px-6 py-3.5">Display ({currency})</th>
                    <th className="px-6 py-3.5">Movement</th>
                    <th className="px-6 py-3.5">Category &amp; Source</th>
                    <th className="px-6 py-3.5">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                  {(phone.marketPrices || []).map((mp) => (
                    <tr
                      key={mp.id}
                      className={
                        mp.marketId === region.marketId
                          ? 'bg-lavender/10'
                          : 'hover:bg-pearl/40 dark:hover:bg-white/[0.02]'
                      }
                    >
                      <td className="px-6 py-4">
                        <Link
                          to={`/markets/${mp.market?.slug}`}
                          className="font-semibold hover:text-lavender-deep dark:hover:text-lavender"
                        >
                          {mp.market?.name}
                        </Link>
                        <p className="text-xs text-muted">
                          {mp.market?.city?.country?.flagEmoji} {mp.market?.city?.name},{' '}
                          {mp.market?.city?.country?.name}
                        </p>
                      </td>
                      <td className="px-6 py-4 tabular-nums font-semibold">
                        {formatMoney(mp.nativePriceAmount, mp.nativeCurrency)}
                        <p className="text-[11px] font-normal text-muted">{mp.variantLabel}</p>
                      </td>
                      <td className="px-6 py-4 tabular-nums">
                        <span className="font-semibold">
                          {formatMoney(mp.displayPriceAmount, mp.displayCurrency)}
                        </span>
                        {mp.isConverted && (
                          <p className="text-[10px] font-medium text-amber-600 dark:text-amber-300">
                            Converted estimate
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <PriceMovementPill percentageChange={mp.percentageChange} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col items-start gap-1">
                          <PriceCategoryBadge category={mp.priceCategory} />
                          <VerificationBadge status={mp.verificationStatus} />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-muted">
                        {formatShortDate(mp.collectedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 3. DARK HISTORICAL PRICE TRACKING SECTION */}
      <section id="price-tracking" className="bg-obsidian py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="ma-dark-card p-6 sm:p-8">
            <h2 className="mb-2 text-2xl font-semibold">Price History &amp; Market Tracking</h2>
            <p className="mb-6 text-xs text-muted">
              Track historical pricing across international markets with interactive timeframe controls.
            </p>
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
