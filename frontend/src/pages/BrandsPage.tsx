import { useEffect, useState } from 'react';
import { ArrowRight, Globe, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/StateViews';
import { brandsApi } from '../services/api';
import type { Brand } from '../types';

export function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBrands = async () => {
    try {
      setLoading(true);
      setError(null);
      const list = await brandsApi.list();
      setBrands(list);
    } catch (err) {
      setError((err as Error).message || 'Failed to load smartphone brands');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBrands();
  }, []);

  const filtered = brands.filter(
    (b) =>
      b.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      b.countryOfOrigin.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="bg-white text-obsidian dark:bg-obsidian dark:text-white">
      <section className="ma-silk-bg pb-12 pt-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-end sm:px-6 lg:px-8">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lavender">
              Global Manufacturers
            </span>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Smartphone Brands
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Explore {brands.length} international smartphone brands, their origins, history, and flagship series.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter brands or countries..."
              className="w-full rounded-full border border-white/15 bg-white/5 py-2 pl-10 pr-4 text-xs text-white placeholder:text-muted focus:border-lavender focus:outline-none"
            />
          </div>
        </div>
      </section>

      <section className="bg-pearl/60 py-12 dark:bg-obsidian">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <CardGridSkeleton count={8} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadBrands} />
          ) : filtered.length === 0 ? (
            <EmptyState title="No brands found" description="No manufacturer matched your filter query." />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((brand) => (
                <Link
                  key={brand.id}
                  to={`/brands/${brand.slug}`}
                  className="ma-card-hover flex flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <img
                          src={brand.logoUrl || `/brands/${brand.slug}.svg`}
                          alt={brand.name}
                          className="h-12 w-12 rounded-2xl shadow-sm"
                        />
                        <div>
                          <h2 className="text-lg font-semibold">{brand.name}</h2>
                          <p className="flex items-center gap-1 text-xs text-muted">
                            <Globe className="h-3 w-3" />
                            {brand.countryOfOrigin}
                            {brand.foundedYear ? ` · Est. ${brand.foundedYear}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="ma-badge bg-pearl text-obsidian dark:bg-white/10 dark:text-white">
                        {brand._count?.smartphones ?? 0} models
                      </span>
                    </div>

                    <p className="mt-3.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-muted">
                      {brand.description}
                    </p>

                    {brand.popularSeries.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {brand.popularSeries.slice(0, 3).map((series) => (
                          <span
                            key={series}
                            className="rounded-full bg-lavender/15 px-2.5 py-0.5 text-[11px] font-medium text-lavender-deep dark:text-lavender-soft"
                          >
                            {series}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-end border-t border-slate-100 pt-3.5 text-xs font-semibold text-lavender-deep dark:border-white/10 dark:text-lavender-soft">
                    Explore {brand.name} <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
