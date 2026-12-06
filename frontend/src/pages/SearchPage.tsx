import { useEffect, useState } from 'react';
import { Globe, MapPin, Search, Smartphone as SmartphoneIcon } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { searchApi } from '../services/api';
import type { SearchResults } from '../types';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQ);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setResults(null);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await searchApi.search(trimmed, false);
      setResults(data);
    } catch (err) {
      setError((err as Error).message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const q = searchParams.get('q') || '';
    setQuery(q);
    runSearch(q);
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams(query.trim() ? { q: query.trim() } : {});
  };

  const totalMatches = results
    ? results.smartphones.length +
      results.brands.length +
      results.markets.length +
      results.cities.length +
      results.countries.length
    : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Global Platform Search</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Search smartphones, chipsets, camera specs, brands, mobile markets, cities, and countries.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search anything on Mobile Area..."
              className="ma-input py-2.5 pl-10"
            />
          </div>
          <button type="submit" className="ma-btn-primary">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <LoadingState message="Searching database..." />
      ) : error ? (
        <ErrorState message={error} />
      ) : !results ? (
        <EmptyState
          title="Enter a search term"
          description="Try searching for a phone model (e.g., iPhone 16, Galaxy S24), a processor (Snapdragon), a brand (Nothing), or a market (Rex City)."
        />
      ) : totalMatches === 0 ? (
        <EmptyState
          title={`No results for "${results.query}"`}
          description="Try a different keyword, brand name, city, or specification."
        />
      ) : (
        <div className="space-y-8">
          {results.smartphones.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                <SmartphoneIcon className="h-5 w-5 text-brand-600" />
                Smartphones ({results.smartphones.length})
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {results.smartphones.map((phone) => (
                  <Link
                    key={phone.id}
                    to={`/smartphones/${phone.slug}`}
                    className="ma-card-hover flex items-center gap-3 p-4"
                  >
                    <img
                      src={phone.primaryImageUrl || '/phones/galaxy-s24-ultra.svg'}
                      alt={phone.model}
                      className="h-14 w-14 rounded-lg bg-slate-100 object-contain p-1 dark:bg-navy-800"
                    />
                    <div>
                      <p className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                        {phone.brand?.name}
                      </p>
                      <p className="font-bold text-slate-900 dark:text-white">{phone.model}</p>
                      <p className="text-xs text-slate-500">
                        {[phone.specifications?.processor, phone.specifications?.ram]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.brands.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Brands ({results.brands.length})
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {results.brands.map((b) => (
                  <Link key={b.id} to={`/brands/${b.slug}`} className="ma-card-hover flex items-center gap-3 p-3.5">
                    <img src={b.logoUrl || `/brands/${b.slug}.svg`} alt={b.name} className="h-10 w-10 rounded-lg" />
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{b.name}</p>
                      <p className="text-xs text-slate-500">{b.countryOfOrigin}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.markets.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                <MapPin className="h-5 w-5 text-brand-600" />
                Mobile Markets ({results.markets.length})
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {results.markets.map((mk) => (
                  <Link key={mk.id} to={`/markets/${mk.slug}`} className="ma-card-hover p-4">
                    <p className="font-bold text-slate-900 dark:text-white">{mk.name}</p>
                    <p className="text-xs text-slate-500">
                      {mk.city?.country?.flagEmoji} {mk.city?.name}, {mk.city?.country?.name}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {(results.cities.length > 0 || results.countries.length > 0) && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                <Globe className="h-5 w-5 text-brand-600" />
                Locations
              </h2>
              <div className="flex flex-wrap gap-2">
                {results.countries.map((c) => (
                  <Link key={c.id} to="/markets" className="ma-card px-3.5 py-2 text-xs font-semibold">
                    {c.flagEmoji} {c.name} ({c._count?.cities ?? 0} cities)
                  </Link>
                ))}
                {results.cities.map((ct) => (
                  <Link key={ct.id} to="/markets" className="ma-card px-3.5 py-2 text-xs font-semibold">
                    {ct.country?.flagEmoji} {ct.name}, {ct.country?.name}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
