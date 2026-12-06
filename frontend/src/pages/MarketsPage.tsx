import { useEffect, useState } from 'react';
import { ArrowRight, Building2, Globe, MapPin, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/StateViews';
import { useMarket } from '../context/MarketContext';
import { marketsApi } from '../services/api';
import type { MobileMarket } from '../types';

export function MarketsPage() {
  const { countries, region, setRegion, setCurrency, openSelector } = useMarket();
  const [selectedCountryId, setSelectedCountryId] = useState<string>('');
  const [selectedCityId, setSelectedCityId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [markets, setMarkets] = useState<MobileMarket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMarkets = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await marketsApi.list({
        countryId: selectedCountryId || undefined,
        cityId: selectedCityId || undefined,
        search: search.trim() || undefined,
      });
      setMarkets(data);
    } catch (err) {
      setError((err as Error).message || 'Failed to load mobile markets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMarkets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCountryId, selectedCityId]);

  const activeCountry = countries.find((c) => c.id === selectedCountryId);
  const availableCities = activeCountry
    ? activeCountry.states?.flatMap((s) => s.cities || []) || []
    : countries.flatMap((c) => c.states?.flatMap((s) => s.cities || []) || []);

  return (
    <div className="bg-white text-obsidian dark:bg-obsidian dark:text-white">
      {/* Dark Market Explorer Header */}
      <section className="ma-silk-bg pb-14 pt-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lavender">
                Country → Province → City → Mobile Market
              </span>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                International Mobile Markets
              </h1>
              <p className="mt-2 max-w-xl text-sm text-muted">
                Navigate countries, provinces, cities, and regional trading hubs to inspect localized smartphone pricing.
              </p>
            </div>

            {/* Active Location Hierarchy Card */}
            <div className="ma-glass flex items-center justify-between gap-5 px-5 py-3.5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-lavender-soft">
                  Selected Hierarchy
                </p>
                <p className="mt-0.5 text-xs font-medium text-white">
                  {region.marketName
                    ? `${region.countryName} → ${region.stateName} → ${region.cityName} → ${region.marketName}`
                    : 'Global Market View'}
                </p>
              </div>
              <button type="button" onClick={openSelector} className="ma-btn-primary px-4 py-1.5 text-xs">
                Change
              </button>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadMarkets();
            }}
            className="ma-glass mt-8 grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search market, city, or country..."
                className="w-full rounded-xl border border-white/10 bg-obsidian py-2 pl-10 pr-3 text-xs text-white placeholder:text-muted focus:border-lavender focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by country"
              value={selectedCountryId}
              onChange={(e) => {
                setSelectedCountryId(e.target.value);
                setSelectedCityId('');
              }}
              className="rounded-xl border border-white/10 bg-obsidian px-3.5 py-2 text-xs text-white focus:border-lavender focus:outline-none"
            >
              <option value="">All Countries ({countries.length})</option>
              {countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.flagEmoji} {c.name} ({c.currencyCode})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by city"
              value={selectedCityId}
              onChange={(e) => setSelectedCityId(e.target.value)}
              className="rounded-xl border border-white/10 bg-obsidian px-3.5 py-2 text-xs text-white focus:border-lavender focus:outline-none"
            >
              <option value="">All Cities</option>
              {availableCities.map((ct) => (
                <option key={ct.id} value={ct.id}>
                  {ct.name}
                </option>
              ))}
            </select>

            <button type="submit" className="ma-btn-primary py-2 text-xs">
              <Globe className="h-3.5 w-3.5" />
              Explore Markets
            </button>
          </form>
        </div>
      </section>

      {/* Light Market Directory Grid */}
      <section className="bg-pearl/60 py-12 dark:bg-obsidian">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <CardGridSkeleton count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadMarkets} />
          ) : markets.length === 0 ? (
            <EmptyState
              title="No mobile markets matched"
              description="Adjust your country, city, or search filters."
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {markets.map((mk) => {
                const isSelected = region.marketId === mk.id;
                return (
                  <div
                    key={mk.id}
                    className={`ma-card flex flex-col justify-between p-6 ${
                      isSelected ? 'ring-2 ring-lavender' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="ma-badge bg-pearl text-obsidian dark:bg-white/10 dark:text-white">
                          {mk.city?.country?.flagEmoji} {mk.city?.country?.name}
                        </span>
                        <span className="text-xs font-semibold text-lavender-deep dark:text-lavender-soft">
                          {mk.city?.country?.currencyCode}
                        </span>
                      </div>

                      <Link to={`/markets/${mk.slug}`}>
                        <h2 className="mt-4 text-xl font-semibold transition-colors hover:text-lavender-deep dark:hover:text-lavender">
                          {mk.name}
                        </h2>
                      </Link>

                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-muted">
                        <MapPin className="h-3.5 w-3.5 text-lavender-deep dark:text-lavender" />
                        {mk.city?.state?.name} → {mk.city?.name}
                      </p>

                      {mk.address && <p className="mt-2 text-xs text-muted">{mk.address}</p>}

                      {mk.description && (
                        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-muted">
                          {mk.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 space-y-3 border-t border-slate-100 pt-4 dark:border-white/10">
                      <div className="flex items-center justify-between text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5" />
                          {mk._count?.shops ?? 0} public shops
                        </span>
                        <span>{mk._count?.marketPrices ?? 0} tracked phones</span>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!mk.city?.country || !mk.city.state) return;
                            setRegion({
                              countryId: mk.city.country.id,
                              countryName: mk.city.country.name,
                              countryFlag: mk.city.country.flagEmoji,
                              stateId: mk.city.state.id,
                              stateName: mk.city.state.name,
                              cityId: mk.city.id,
                              cityName: mk.city.name,
                              marketId: mk.id,
                              marketName: mk.name,
                              marketSlug: mk.slug,
                              nativeCurrency: mk.city.country.currencyCode,
                            });
                            setCurrency(mk.city.country.currencyCode);
                          }}
                          className={`flex-1 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                            isSelected
                              ? 'bg-gain text-obsidian'
                              : 'bg-obsidian text-white hover:bg-charcoal dark:bg-white/10 dark:hover:bg-white/20'
                          }`}
                        >
                          {isSelected ? 'Active Market' : 'Select Market'}
                        </button>

                        <Link to={`/markets/${mk.slug}`} className="ma-btn-secondary px-4 py-2 text-xs">
                          Explore <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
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
