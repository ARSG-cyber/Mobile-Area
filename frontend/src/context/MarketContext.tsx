import React, { createContext, useContext, useEffect, useState } from 'react';
import { marketsApi } from '../services/api';
import type { Country, SupportedCurrency } from '../types';

export interface SelectedRegion {
  countryId: string | null;
  countryName: string | null;
  countryFlag: string | null;
  stateId: string | null;
  stateName: string | null;
  cityId: string | null;
  cityName: string | null;
  marketId: string | null;
  marketName: string | null;
  marketSlug: string | null;
  nativeCurrency: SupportedCurrency | null;
}

const DEFAULT_REGION: SelectedRegion = {
  countryId: null,
  countryName: null,
  countryFlag: null,
  stateId: null,
  stateName: null,
  cityId: null,
  cityName: null,
  marketId: null,
  marketName: null,
  marketSlug: null,
  nativeCurrency: null,
};

interface MarketContextValue {
  region: SelectedRegion;
  setRegion: (region: SelectedRegion) => void;
  clearRegion: () => void;
  currency: SupportedCurrency;
  setCurrency: (c: SupportedCurrency) => void;
  countries: Country[];
  isSelectorOpen: boolean;
  openSelector: () => void;
  closeSelector: () => void;
  compareIds: string[];
  toggleCompareId: (id: string) => void;
  clearCompareIds: () => void;
}

const MarketContext = createContext<MarketContextValue | undefined>(undefined);

export function MarketProvider({ children }: { children: React.ReactNode }) {
  const [region, setRegionState] = useState<SelectedRegion>(() => {
    try {
      const saved = localStorage.getItem('ma_region');
      return saved ? { ...DEFAULT_REGION, ...JSON.parse(saved) } : DEFAULT_REGION;
    } catch {
      return DEFAULT_REGION;
    }
  });

  const [currency, setCurrencyState] = useState<SupportedCurrency>(() => {
    const saved = localStorage.getItem('ma_currency') as SupportedCurrency | null;
    return saved || 'USD';
  });

  const [compareIds, setCompareIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('ma_compare_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [countries, setCountries] = useState<Country[]>([]);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);

  useEffect(() => {
    marketsApi
      .countries()
      .then((list) => {
        setCountries(list);
        // If user has never selected a region, default cleanly to Rex City, Faisalabad, Pakistan
        // so regional market intelligence is immediately visible while remaining switchable anytime.
        const hasSaved = localStorage.getItem('ma_region_initialized');
        if (!hasSaved && list.length > 0) {
          const pk = list.find((c) => c.code === 'PK') || list[0];
          const punjab = pk.states?.find((s) => s.name === 'Punjab') || pk.states?.[0];
          const fsd = punjab?.cities?.find((ct) => ct.name === 'Faisalabad') || punjab?.cities?.[0];
          const rex = fsd?.markets?.find((m) => m.slug === 'rex-city-faisalabad') || fsd?.markets?.[0];
          if (pk && punjab && fsd && rex) {
            const initial: SelectedRegion = {
              countryId: pk.id,
              countryName: pk.name,
              countryFlag: pk.flagEmoji,
              stateId: punjab.id,
              stateName: punjab.name,
              cityId: fsd.id,
              cityName: fsd.name,
              marketId: rex.id,
              marketName: rex.name,
              marketSlug: rex.slug,
              nativeCurrency: pk.currencyCode,
            };
            setRegionState(initial);
            setCurrencyState(pk.currencyCode);
            localStorage.setItem('ma_region', JSON.stringify(initial));
            localStorage.setItem('ma_currency', pk.currencyCode);
            localStorage.setItem('ma_region_initialized', '1');
          }
        }
      })
      .catch(() => {
        // Ignore silent failure on initial mount; components handle retry
      });
  }, []);

  const setRegion = (next: SelectedRegion) => {
    setRegionState(next);
    localStorage.setItem('ma_region', JSON.stringify(next));
    localStorage.setItem('ma_region_initialized', '1');
  };

  const clearRegion = () => {
    setRegionState(DEFAULT_REGION);
    localStorage.setItem('ma_region', JSON.stringify(DEFAULT_REGION));
    localStorage.setItem('ma_region_initialized', '1');
  };

  const setCurrency = (c: SupportedCurrency) => {
    setCurrencyState(c);
    localStorage.setItem('ma_currency', c);
  };

  const toggleCompareId = (id: string) => {
    setCompareIds((prev) => {
      let next: string[];
      if (prev.includes(id)) {
        next = prev.filter((item) => item !== id);
      } else {
        if (prev.length >= 3) {
          next = [...prev.slice(1), id];
        } else {
          next = [...prev, id];
        }
      }
      localStorage.setItem('ma_compare_ids', JSON.stringify(next));
      return next;
    });
  };

  const clearCompareIds = () => {
    setCompareIds([]);
    localStorage.setItem('ma_compare_ids', '[]');
  };

  return (
    <MarketContext.Provider
      value={{
        region,
        setRegion,
        clearRegion,
        currency,
        setCurrency,
        countries,
        isSelectorOpen,
        openSelector: () => setIsSelectorOpen(true),
        closeSelector: () => setIsSelectorOpen(false),
        compareIds,
        toggleCompareId,
        clearCompareIds,
      }}
    >
      {children}
    </MarketContext.Provider>
  );
}

export function useMarket() {
  const ctx = useContext(MarketContext);
  if (!ctx) throw new Error('useMarket must be used within MarketProvider');
  return ctx;
}
