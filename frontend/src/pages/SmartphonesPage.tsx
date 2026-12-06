import { useEffect, useState } from 'react';
import { GitCompare, Search, SlidersHorizontal, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { SmartphoneCard } from '../components/SmartphoneCard';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/StateViews';
import { useMarket } from '../context/MarketContext';
import { useSocket } from '../context/SocketContext';
import { brandsApi, smartphonesApi } from '../services/api';
import type { Brand, Smartphone } from '../types';

export function SmartphonesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { region, currency, compareIds, clearCompareIds } = useMarket();
  const { updateVersion } = useSocket();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [brandSlug, setBrandSlug] = useState(searchParams.get('brand') || '');
  const [availability, setAvailability] = useState(searchParams.get('availability') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [brands, setBrands] = useState<Brand[]>([]);
  const [smartphones, setSmartphones] = useState<Smartphone[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    brandsApi.list().then(setBrands).catch(() => {});
  }, []);

  const fetchPhones = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await smartphonesApi.list({
        page,
        limit: 12,
        search: search || undefined,
        brand: brandSlug || undefined,
        availability: availability || undefined,
        sort,
        marketId: region.marketId || undefined,
        currency,
      });
      setSmartphones(res.data);
      setTotalPages(res.meta?.totalPages || 1);
      setTotalCount(res.meta?.total || res.data.length);
    } catch (err) {
      setError((err as Error).message || 'Failed to load smartphones');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPhones();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, brandSlug, availability, sort, region.marketId, currency, updateVersion]);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    const nextParams = new URLSearchParams();
    if (search) nextParams.set('search', search);
    if (brandSlug) nextParams.set('brand', brandSlug);
    if (availability) nextParams.set('availability', availability);
    if (sort) nextParams.set('sort', sort);
    setSearchParams(nextParams);
    fetchPhones();
  };

  const resetFilters = () => {
    setSearch('');
    setBrandSlug('');
    setAvailability('');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="bg-white text-obsidian dark:bg-obsidian dark:text-white">
      {/* Cinematic Dark Catalog Header */}
      <section className="ma-silk-bg pb-12 pt-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lavender">
                International Catalog
              </span>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Smartphones
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                {totalCount} smartphones indexed with regional pricing
                {region.marketName ? ` for ${region.marketName}, ${region.cityName}` : ''}.
              </p>
            </div>

            {compareIds.length > 0 && (
              <div className="ma-glass flex items-center gap-2.5 px-4 py-2">
                <GitCompare className="h-4 w-4 text-lavender" />
                <span className="text-xs font-semibold text-white">
                  {compareIds.length} selected
                </span>
                <Link to="/compare" className="ma-btn-primary px-3 py-1 text-xs">
                  Compare
                </Link>
                <button
                  type="button"
                  onClick={clearCompareIds}
                  className="text-muted hover:text-white"
                  aria-label="Clear compare selection"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <form
            onSubmit={handleFilterSubmit}
            className="ma-glass mt-7 grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search model, brand, or chipset..."
                className="w-full rounded-xl border border-white/10 bg-obsidian py-2 pl-10 pr-3 text-xs text-white placeholder:text-muted focus:border-lavender focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by brand"
              value={brandSlug}
              onChange={(e) => {
                setBrandSlug(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-white/10 bg-obsidian px-3.5 py-2 text-xs text-white focus:border-lavender focus:outline-none"
            >
              <option value="">All Brands (18)</option>
              {brands.map((b) => (
                <option key={b.id} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort smartphones"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-white/10 bg-obsidian px-3.5 py-2 text-xs text-white focus:border-lavender focus:outline-none"
            >
              <option value="newest">Newest Releases</option>
              <option value="trending">Trending First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name">Model Name (A–Z)</option>
            </select>

            <div className="flex gap-2">
              <button type="submit" className="ma-btn-primary flex-1 py-2 text-xs">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Apply
              </button>
              {(search || brandSlug || availability) && (
                <button type="button" onClick={resetFilters} className="ma-btn-dark px-3 py-2 text-xs">
                  Reset
                </button>
              )}
            </div>
          </form>
        </div>
      </section>

      {/* Clean Light Discovery Grid */}
      <section className="bg-pearl/60 py-12 dark:bg-obsidian">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <CardGridSkeleton count={8} />
          ) : error ? (
            <ErrorState message={error} onRetry={fetchPhones} />
          ) : smartphones.length === 0 ? (
            <EmptyState
              title="No smartphones matched your filters"
              description="Try clearing your brand or search filters to explore all indexed smartphones."
              action={
                <button type="button" onClick={resetFilters} className="ma-btn-primary">
                  Reset Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {smartphones.map((phone) => (
                  <SmartphoneCard key={phone.id} smartphone={phone} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="ma-btn-secondary px-4 py-1.5 text-xs"
                  >
                    Previous
                  </button>
                  <span className="text-xs font-medium text-muted">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="ma-btn-secondary px-4 py-1.5 text-xs"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
