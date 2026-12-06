import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Globe, Layers } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { SmartphoneCard } from '../components/SmartphoneCard';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useMarket } from '../context/MarketContext';
import { brandsApi } from '../services/api';
import type { Brand } from '../types';

export function BrandDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { region, currency } = useMarket();
  const [brand, setBrand] = useState<Brand | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBrand = async () => {
    if (!slug) return;
    try {
      setLoading(true);
      setError(null);
      const data = await brandsApi.get(slug, {
        marketId: region.marketId || undefined,
        currency,
      });
      setBrand(data);
    } catch (err) {
      setError((err as Error).message || 'Failed to load brand details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBrand();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, region.marketId, currency]);

  if (loading) return <LoadingState message="Loading brand profile..." />;
  if (error || !brand) return <ErrorState message={error || 'Brand not found'} onRetry={loadBrand} />;

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/brands"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to All Brands
      </Link>

      <div className="ma-card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="flex items-start gap-4">
            <img
              src={brand.logoUrl || `/brands/${brand.slug}.svg`}
              alt={brand.name}
              className="h-16 w-16 rounded-2xl shadow-sm"
            />
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{brand.name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Globe className="h-3.5 w-3.5" />
                  Origin: {brand.countryOfOrigin}
                </span>
                {brand.foundedYear && <span>Founded: {brand.foundedYear}</span>}
              </div>
            </div>
          </div>

          {brand.websiteUrl && (
            <a
              href={brand.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="ma-btn-secondary text-xs"
            >
              Official Manufacturer Site
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 border-t border-slate-100 pt-6 md:grid-cols-2 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Company Overview
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {brand.description}
            </p>
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              History &amp; Background
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {brand.history}
            </p>
          </div>
        </div>

        {brand.popularSeries.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Layers className="h-3.5 w-3.5" />
              Popular Smartphone Series
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {brand.popularSeries.map((series) => (
                <span
                  key={series}
                  className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-300"
                >
                  {series}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <section>
        <h2 className="mb-5 text-2xl font-bold text-slate-900 dark:text-white">
          {brand.name} Smartphones ({brand.smartphones?.length ?? 0})
        </h2>
        {!brand.smartphones || brand.smartphones.length === 0 ? (
          <EmptyState
            title="No models indexed yet"
            description={`No ${brand.name} smartphones are currently in the database.`}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {brand.smartphones.map((phone) => (
              <SmartphoneCard key={phone.id} smartphone={{ ...phone, brand }} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
