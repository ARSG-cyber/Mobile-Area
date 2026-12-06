import { useEffect, useMemo, useState } from 'react';
import { Check, Globe, MapPin, Search, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import { userApi } from '../services/api';

export function MarketSelectorModal() {
  const {
    countries,
    region,
    setRegion,
    clearRegion,
    setCurrency,
    isSelectorOpen,
    closeSelector,
  } = useMarket();
  const { user } = useAuth();

  const [countrySearch, setCountrySearch] = useState('');
  const [selectedCountryId, setSelectedCountryId] = useState<string>(region.countryId || '');
  const [selectedStateId, setSelectedStateId] = useState<string>(region.stateId || '');
  const [selectedCityId, setSelectedCityId] = useState<string>(region.cityId || '');
  const [selectedMarketId, setSelectedMarketId] = useState<string>(region.marketId || '');
  const [syncLocalCurrency, setSyncLocalCurrency] = useState(true);

  useEffect(() => {
    if (isSelectorOpen) {
      setSelectedCountryId(region.countryId || countries[0]?.id || '');
      setSelectedStateId(region.stateId || '');
      setSelectedCityId(region.cityId || '');
      setSelectedMarketId(region.marketId || '');
    }
  }, [isSelectorOpen, region, countries]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.states?.some((s) =>
          s.cities?.some(
            (ct) =>
              ct.name.toLowerCase().includes(q) ||
              ct.markets?.some((m) => m.name.toLowerCase().includes(q))
          )
        )
    );
  }, [countries, countrySearch]);

  const activeCountry = useMemo(
    () => countries.find((c) => c.id === selectedCountryId) || null,
    [countries, selectedCountryId]
  );

  const states = useMemo(() => activeCountry?.states || [], [activeCountry]);
  const activeState = useMemo(
    () => states.find((s) => s.id === selectedStateId) || states[0] || null,
    [states, selectedStateId]
  );

  const cities = useMemo(() => activeState?.cities || [], [activeState]);
  const activeCity = useMemo(
    () => cities.find((ct) => ct.id === selectedCityId) || cities[0] || null,
    [cities, selectedCityId]
  );

  const markets = useMemo(() => activeCity?.markets || [], [activeCity]);
  const activeMarket = useMemo(
    () => markets.find((m) => m.id === selectedMarketId) || markets[0] || null,
    [markets, selectedMarketId]
  );

  if (!isSelectorOpen) return null;

  const handleApply = async () => {
    if (!activeCountry || !activeState || !activeCity || !activeMarket) return;

    const nextRegion = {
      countryId: activeCountry.id,
      countryName: activeCountry.name,
      countryFlag: activeCountry.flagEmoji,
      stateId: activeState.id,
      stateName: activeState.name,
      cityId: activeCity.id,
      cityName: activeCity.name,
      marketId: activeMarket.id,
      marketName: activeMarket.name,
      marketSlug: activeMarket.slug,
      nativeCurrency: activeCountry.currencyCode,
    };

    setRegion(nextRegion);
    if (syncLocalCurrency) {
      setCurrency(activeCountry.currencyCode);
    }

    if (user) {
      try {
        await userApi.updatePreferences({
          preferredCountryId: activeCountry.id,
          preferredStateId: activeState.id,
          preferredCityId: activeCity.id,
          preferredMarketId: activeMarket.id,
          ...(syncLocalCurrency ? { preferredCurrency: activeCountry.currencyCode } : {}),
        });
      } catch {
        // Local persistence already updated
      }
    }

    closeSelector();
  };

  const handleQuickSelect = (countryCode: string, marketSlug: string) => {
    const c = countries.find((item) => item.code === countryCode);
    if (!c) return;
    for (const s of c.states || []) {
      for (const ct of s.cities || []) {
        const m = (ct.markets || []).find((mk) => mk.slug === marketSlug);
        if (m) {
          setSelectedCountryId(c.id);
          setSelectedStateId(s.id);
          setSelectedCityId(ct.id);
          setSelectedMarketId(m.id);
          return;
        }
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="ma-card max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <Globe className="h-5 w-5 text-brand-600 dark:text-brand-400" />
              Select International Market
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Choose Country → State/Province → City → Mobile Market. Selected market prices update across Mobile Area.
            </p>
          </div>
          <button
            type="button"
            onClick={closeSelector}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-navy-800 dark:hover:text-white"
            aria-label="Close market selector"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Regional Shortcuts */}
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Popular Regional Hubs
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[
              { label: '🇵🇰 Rex City, Faisalabad', code: 'PK', slug: 'rex-city-faisalabad' },
              { label: '🇵🇰 Hafeez Center, Lahore', code: 'PK', slug: 'hafeez-center-lahore' },
              { label: '🇦🇪 Al Fahidi, Dubai', code: 'AE', slug: 'al-fahidi-dubai' },
              { label: '🇬🇧 Tottenham Ct Rd, London', code: 'GB', slug: 'tottenham-court-road-london' },
              { label: '🇺🇸 Midtown, New York', code: 'US', slug: 'midtown-manhattan-nyc' },
            ].map((hub) => (
              <button
                key={hub.slug}
                type="button"
                onClick={() => handleQuickSelect(hub.code, hub.slug)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-200 dark:hover:border-brand-600"
              >
                {hub.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={countrySearch}
            onChange={(e) => setCountrySearch(e.target.value)}
            placeholder="Filter countries, cities, or mobile markets..."
            className="ma-input pl-9"
          />
        </div>

        {/* 4-Step Hierarchical Selection Grid */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Country */}
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              1. Country
            </label>
            <div className="mt-2 max-h-48 space-y-1 overflow-y-auto pr-1">
              {filteredCountries.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCountryId(c.id);
                    const firstState = c.states?.[0];
                    const firstCity = firstState?.cities?.[0];
                    const firstMarket = firstCity?.markets?.[0];
                    setSelectedStateId(firstState?.id || '');
                    setSelectedCityId(firstCity?.id || '');
                    setSelectedMarketId(firstMarket?.id || '');
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                    activeCountry?.id === c.id
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-navy-800'
                  }`}
                >
                  <span className="truncate">
                    {c.flagEmoji} {c.name}
                  </span>
                  <span className="text-[10px] opacity-75">{c.currencyCode}</span>
                </button>
              ))}
            </div>
          </div>

          {/* State / Province */}
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              2. State / Province
            </label>
            <div className="mt-2 max-h-48 space-y-1 overflow-y-auto pr-1">
              {states.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedStateId(s.id);
                    const firstCity = s.cities?.[0];
                    const firstMarket = firstCity?.markets?.[0];
                    setSelectedCityId(firstCity?.id || '');
                    setSelectedMarketId(firstMarket?.id || '');
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                    activeState?.id === s.id
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-navy-800'
                  }`}
                >
                  <span className="truncate">{s.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* City */}
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              3. City
            </label>
            <div className="mt-2 max-h-48 space-y-1 overflow-y-auto pr-1">
              {cities.map((ct) => (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() => {
                    setSelectedCityId(ct.id);
                    setSelectedMarketId(ct.markets?.[0]?.id || '');
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                    activeCity?.id === ct.id
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-navy-800'
                  }`}
                >
                  <span className="truncate">{ct.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Market */}
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              4. Mobile Market
            </label>
            <div className="mt-2 max-h-48 space-y-1 overflow-y-auto pr-1">
              {markets.map((mk) => (
                <button
                  key={mk.id}
                  type="button"
                  onClick={() => setSelectedMarketId(mk.id)}
                  className={`flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                    activeMarket?.id === mk.id
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-navy-800'
                  }`}
                >
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{mk.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary & Actions */}
        <div className="mt-5 flex flex-col justify-between gap-4 border-t border-slate-200 pt-4 sm:flex-row sm:items-center dark:border-slate-800">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
              Selected:{' '}
              <span className="font-semibold text-brand-600 dark:text-brand-400">
                {activeMarket
                  ? `${activeMarket.name}, ${activeCity?.name}, ${activeState?.name}, ${activeCountry?.name}`
                  : 'Global Market View'}
              </span>
            </p>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <input
                type="checkbox"
                checked={syncLocalCurrency}
                onChange={(e) => setSyncLocalCurrency(e.target.checked)}
                className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Switch display currency to {activeCountry?.currencyCode || 'local currency'}
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                clearRegion();
                closeSelector();
              }}
              className="ma-btn-secondary py-2 text-xs"
            >
              Global View
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={!activeMarket}
              className="ma-btn-primary py-2 text-xs"
            >
              <Check className="h-4 w-4" />
              Apply Market
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
