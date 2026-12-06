import { useEffect, useState } from 'react';
import { GitCompare, Plus, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PriceMovementPill } from '../components/PriceBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useMarket } from '../context/MarketContext';
import { compareApi, smartphonesApi } from '../services/api';
import type { Smartphone } from '../types';
import { formatMoney } from '../utils/formatters';

const SPEC_GROUPS: Array<{
  title: string;
  fields: Array<{ key: keyof NonNullable<Smartphone['specifications']>; label: string }>;
}> = [
  {
    title: 'Display',
    fields: [
      { key: 'screenSize', label: 'Screen Size' },
      { key: 'displayTechnology', label: 'Panel Technology' },
      { key: 'resolution', label: 'Resolution' },
      { key: 'refreshRate', label: 'Refresh Rate' },
    ],
  },
  {
    title: 'Performance',
    fields: [
      { key: 'processor', label: 'Processor' },
      { key: 'ram', label: 'RAM' },
      { key: 'storage', label: 'Internal Storage' },
      { key: 'expandableStorage', label: 'Expandable Storage' },
    ],
  },
  {
    title: 'Camera',
    fields: [
      { key: 'mainCamera', label: 'Main Camera' },
      { key: 'ultraWideCamera', label: 'Ultra-Wide' },
      { key: 'telephotoCamera', label: 'Telephoto' },
      { key: 'frontCamera', label: 'Selfie Camera' },
      { key: 'videoRecording', label: 'Video Recording' },
    ],
  },
  {
    title: 'Battery & Connectivity',
    fields: [
      { key: 'batteryCapacity', label: 'Battery Capacity' },
      { key: 'chargingSpeed', label: 'Wired Charging' },
      { key: 'wirelessCharging', label: 'Wireless Charging' },
      { key: 'operatingSystem', label: 'Operating System' },
      { key: 'waterResistance', label: 'Water Resistance' },
      { key: 'weight', label: 'Weight' },
    ],
  },
];

export function ComparePage() {
  const { compareIds, toggleCompareId, region, currency } = useMarket();

  const [allPhones, setAllPhones] = useState<Smartphone[]>([]);
  const [comparedPhones, setComparedPhones] = useState<Smartphone[]>([]);
  const [differences, setDifferences] = useState<Record<string, boolean>>({});
  const [highlightOnlyDiffs, setHighlightOnlyDiffs] = useState(false);
  const [pickerId, setPickerId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    smartphonesApi
      .list({ limit: 50, sort: 'name' })
      .then((res) => {
        setAllPhones(res.data);
        if (compareIds.length === 0 && res.data.length >= 2) {
          const s24 = res.data.find((p) => p.slug === 'samsung-galaxy-s24-ultra');
          const ip16 = res.data.find((p) => p.slug === 'apple-iphone-16-pro-max');
          if (s24 && ip16) {
            toggleCompareId(ip16.id);
            toggleCompareId(s24.id);
          }
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (compareIds.length === 0) {
      setComparedPhones([]);
      return;
    }
    setLoading(true);
    setError(null);
    compareApi
      .compare({
        ids: compareIds,
        marketId: region.marketId || undefined,
        currency,
      })
      .then((res) => {
        setComparedPhones(res.smartphones);
        setDifferences(res.differences);
      })
      .catch((err) => setError((err as Error).message || 'Comparison failed'))
      .finally(() => setLoading(false));
  }, [compareIds, region.marketId, currency]);

  const handleAddPhone = () => {
    if (!pickerId || compareIds.includes(pickerId)) return;
    toggleCompareId(pickerId);
    setPickerId('');
  };

  return (
    <div className="bg-white text-obsidian dark:bg-obsidian dark:text-white">
      {/* Dark Studio Compare Hero */}
      <section className="ma-silk-bg pb-14 pt-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lavender">
                Side-by-Side Intelligence
              </span>
              <h1 className="mt-2 flex items-center gap-2.5 text-3xl font-semibold tracking-tight sm:text-4xl">
                <GitCompare className="h-7 w-7 text-lavender" />
                Compare Smartphones
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                Compare up to three smartphones across hardware specifications and regional market pricing.
              </p>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white backdrop-blur-md">
              <input
                type="checkbox"
                checked={highlightOnlyDiffs}
                onChange={(e) => setHighlightOnlyDiffs(e.target.checked)}
                className="rounded border-white/30 bg-obsidian text-lavender focus:ring-lavender"
              />
              Show differences only
            </label>
          </div>

          {/* Add Smartphone Picker */}
          <div className="ma-glass mt-7 flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
            <select
              aria-label="Choose a smartphone to compare"
              value={pickerId}
              onChange={(e) => setPickerId(e.target.value)}
              className="flex-1 rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-xs text-white focus:border-lavender focus:outline-none"
            >
              <option value="">Add smartphone to compare (max 3)...</option>
              {allPhones
                .filter((p) => !compareIds.includes(p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.brand?.name} {p.model}
                  </option>
                ))}
            </select>
            <button
              type="button"
              onClick={handleAddPhone}
              disabled={!pickerId}
              className="ma-btn-primary px-5 py-2.5 text-xs"
            >
              <Plus className="h-4 w-4" />
              Add Device
            </button>
          </div>

          {/* Large Studio Showcase Cards */}
          {comparedPhones.length > 0 && (
            <div
              className={`mt-8 grid grid-cols-1 gap-5 ${
                comparedPhones.length === 1
                  ? 'md:grid-cols-1 max-w-md'
                  : comparedPhones.length === 2
                    ? 'md:grid-cols-2'
                    : 'md:grid-cols-3'
              }`}
            >
              {comparedPhones.map((phone) => {
                const p = phone.selectedMarketPrice;
                return (
                  <div key={phone.id} className="ma-dark-card relative flex flex-col items-center p-6 text-center">
                    <button
                      type="button"
                      onClick={() => toggleCompareId(phone.id)}
                      className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-muted hover:text-white"
                      aria-label={`Remove ${phone.model}`}
                    >
                      <X className="h-4 w-4" />
                    </button>

                    <Link to={`/smartphones/${phone.slug}`} className="group">
                      <img
                        src={phone.primaryImageUrl || '/phones/galaxy-s24-ultra.svg'}
                        alt={phone.model}
                        className="h-44 w-44 object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </Link>

                    <span className="mt-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-lavender">
                      {phone.brand?.name}
                    </span>
                    <Link
                      to={`/smartphones/${phone.slug}`}
                      className="mt-1 text-xl font-semibold text-white hover:text-lavender-soft"
                    >
                      {phone.model}
                    </Link>

                    {p ? (
                      <div className="mt-4 w-full rounded-2xl border border-white/10 bg-obsidian/70 p-3">
                        <p className="text-[11px] text-muted">
                          {p.market?.name}, {p.market?.city?.name}
                        </p>
                        <div className="mt-1 flex items-center justify-center gap-2">
                          <span className="tabular-nums text-lg font-bold text-white">
                            {formatMoney(p.displayPriceAmount, p.displayCurrency)}
                          </span>
                          <PriceMovementPill percentageChange={p.percentageChange} />
                        </div>
                      </div>
                    ) : (
                      <p className="mt-4 text-xs text-muted">No price recorded</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Clean White Comparison Sections */}
      <section className="bg-pearl/60 py-14 dark:bg-obsidian">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingState message="Comparing specifications & market prices..." />
          ) : error ? (
            <ErrorState message={error} />
          ) : comparedPhones.length === 0 ? (
            <EmptyState
              title="Select smartphones to compare"
              description="Choose up to 3 smartphones above to compare their specifications and regional market prices."
            />
          ) : (
            <div className="space-y-6">
              {SPEC_GROUPS.map((group) => {
                const visibleFields = group.fields.filter(
                  (f) => !highlightOnlyDiffs || differences[f.key] !== false
                );
                if (visibleFields.length === 0) return null;

                return (
                  <div key={group.title} className="ma-card overflow-hidden p-6">
                    <h2 className="border-b border-slate-100 pb-3 text-sm font-bold uppercase tracking-[0.14em] text-obsidian dark:border-white/10 dark:text-lavender-soft">
                      {group.title}
                    </h2>
                    <div className="mt-2 divide-y divide-slate-100 dark:divide-white/10">
                      {visibleFields.map((field) => {
                        const values = comparedPhones.map(
                          (p) => p.specifications?.[field.key] || 'Not available'
                        );
                        const isDifferent = new Set(values).size > 1;
                        return (
                          <div
                            key={field.key}
                            className={`grid grid-cols-1 gap-3 py-3.5 md:grid-cols-12 md:items-center ${
                              isDifferent ? 'bg-lavender/[0.06] -mx-3 px-3 rounded-xl' : ''
                            }`}
                          >
                            <div className="flex items-center gap-2 text-xs font-semibold text-muted md:col-span-3">
                              <span>{field.label}</span>
                              {isDifferent && (
                                <span className="h-1.5 w-1.5 rounded-full bg-lavender" title="Different across devices" />
                              )}
                            </div>
                            <div
                              className={`grid gap-4 md:col-span-9 ${
                                comparedPhones.length === 1
                                  ? 'grid-cols-1'
                                  : comparedPhones.length === 2
                                    ? 'grid-cols-2'
                                    : 'grid-cols-3'
                              }`}
                            >
                              {values.map((val, idx) => (
                                <div
                                  key={comparedPhones[idx].id}
                                  className={`text-xs sm:text-sm ${
                                    val === 'Not available'
                                      ? 'italic text-slate-400'
                                      : isDifferent
                                        ? 'font-semibold text-obsidian dark:text-white'
                                        : 'text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  {val}
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
