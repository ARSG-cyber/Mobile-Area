import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  DollarSign,
  History,
  MapPin,
  RefreshCw,
  Shield,
  Smartphone as SmartphoneIcon,
  Tag,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { adminApi, brandsApi, marketsApi, smartphonesApi } from '../services/api';
import type {
  Brand,
  City,
  DataSourceInfo,
  MobileMarket,
  PriceCategory,
  Smartphone,
  SupportedCurrency,
  VerificationStatus,
} from '../types';
import { formatDateTime, formatMoney } from '../utils/formatters';

interface AdminOverview {
  counts: {
    brands: number;
    smartphones: number;
    markets: number;
    prices: number;
    shops: number;
    users: number;
  };
  dataSources: DataSourceInfo[];
  providers: Array<{ slug: string; displayName: string; configured: boolean }>;
  recentHistory: Array<{
    id: string;
    currency: string;
    priceAmount: string;
    variantLabel: string;
    priceCategory: string;
    verificationStatus: string;
    recordedAt: string;
    smartphone: { model: string; brand: { name: string } };
    market: { name: string; city: { name: string } };
    dataSource: { name: string };
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    createdAt: string;
    user?: { email: string; fullName: string } | null;
  }>;
}

type AdminTab = 'overview' | 'prices' | 'smartphones' | 'brands' | 'markets' | 'sources';

export function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [phones, setPhones] = useState<Smartphone[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [markets, setMarkets] = useState<MobileMarket[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Price form
  const [priceForm, setPriceForm] = useState({
    smartphoneId: '',
    marketId: '',
    dataSourceId: '',
    currency: 'PKR' as SupportedCurrency,
    variantLabel: '256GB / 12GB RAM',
    priceAmount: '',
    priceCategory: 'ESTIMATED_MARKET' as PriceCategory,
    verificationStatus: 'DEMONSTRATION' as VerificationStatus,
  });

  // Brand form
  const [brandForm, setBrandForm] = useState({
    name: '',
    countryOfOrigin: '',
    foundedYear: '',
    description: '',
    history: '',
    popularSeries: '',
    isPopular: false,
  });

  // Smartphone form
  const [phoneForm, setPhoneForm] = useState({
    brandId: '',
    model: '',
    availability: 'Available',
    summary: '',
    screenSize: '',
    processor: '',
    ram: '',
    storage: '',
    mainCamera: '',
    batteryCapacity: '',
    operatingSystem: '',
  });

  // Market & Shop form
  const [marketForm, setMarketForm] = useState({
    cityId: '',
    name: '',
    address: '',
    description: '',
  });
  const [shopForm, setShopForm] = useState({
    marketId: '',
    name: '',
    floorOrUnit: '',
    publicAddress: '',
    category: 'Multi-Brand Retail',
    dataSourceName: 'Public Directory Reference',
  });

  const loadAll = async () => {
    try {
      setLoading(true);
      setError(null);
      const [ov, pRes, bRes, mRes, cRes] = await Promise.all([
        adminApi.overview(),
        smartphonesApi.list({ limit: 50 }),
        brandsApi.list(),
        marketsApi.list(),
        marketsApi.cities(),
      ]);
      setOverview(ov);
      setPhones(pRes.data);
      setBrands(bRes);
      setMarkets(mRes);
      setCities(cRes);

      setPriceForm((prev) => ({
        ...prev,
        smartphoneId: prev.smartphoneId || pRes.data[0]?.id || '',
        marketId: prev.marketId || mRes[0]?.id || '',
        dataSourceId: prev.dataSourceId || ov.dataSources[0]?.id || '',
      }));
      setPhoneForm((prev) => ({ ...prev, brandId: prev.brandId || bRes[0]?.id || '' }));
      setMarketForm((prev) => ({ ...prev, cityId: prev.cityId || cRes[0]?.id || '' }));
      setShopForm((prev) => ({ ...prev, marketId: prev.marketId || mRes[0]?.id || '' }));
    } catch (err) {
      setError((err as Error).message || 'Failed to load administrator data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      loadAll();
    } else {
      setLoading(false);
    }
  }, [user?.role]);

  if (authLoading) return <LoadingState message="Verifying administrator permissions..." />;

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="ma-card p-8 text-center">
          <Shield className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            This internal console is restricted to authorized Mobile Area platform administrators.
          </p>
          <Link to="/auth" className="ma-btn-primary mt-5">
            Sign in with Administrator Account
          </Link>
        </div>
      </div>
    );
  }

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 5000);
  };

  const handlePriceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm('Confirm saving this market price record and broadcasting a real-time update?')) {
      return;
    }
    try {
      await adminApi.upsertPrice({
        ...priceForm,
        priceAmount: Number(priceForm.priceAmount),
      });
      showToast('Market price saved to PostgreSQL and broadcast via Socket.IO.');
      setPriceForm((prev) => ({ ...prev, priceAmount: '' }));
      await loadAll();
    } catch (err) {
      setError((err as Error).message || 'Failed to update market price');
    }
  };

  const handleBrandSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm(`Create brand "${brandForm.name}"?`)) return;
    try {
      await adminApi.createBrand({
        ...brandForm,
        foundedYear: brandForm.foundedYear ? Number(brandForm.foundedYear) : null,
        popularSeries: brandForm.popularSeries
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      showToast(`Brand "${brandForm.name}" added.`);
      setBrandForm({
        name: '',
        countryOfOrigin: '',
        foundedYear: '',
        description: '',
        history: '',
        popularSeries: '',
        isPopular: false,
      });
      await loadAll();
    } catch (err) {
      setError((err as Error).message || 'Failed to create brand');
    }
  };

  const handleSmartphoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm(`Add smartphone "${phoneForm.model}" to catalog?`)) return;
    try {
      await adminApi.createSmartphone({
        brandId: phoneForm.brandId,
        model: phoneForm.model,
        availability: phoneForm.availability,
        summary: phoneForm.summary || null,
        specifications: {
          screenSize: phoneForm.screenSize || null,
          processor: phoneForm.processor || null,
          ram: phoneForm.ram || null,
          storage: phoneForm.storage || null,
          mainCamera: phoneForm.mainCamera || null,
          batteryCapacity: phoneForm.batteryCapacity || null,
          operatingSystem: phoneForm.operatingSystem || null,
        },
      });
      showToast(`Smartphone "${phoneForm.model}" added.`);
      setPhoneForm((prev) => ({
        ...prev,
        model: '',
        summary: '',
        screenSize: '',
        processor: '',
        ram: '',
        storage: '',
        mainCamera: '',
        batteryCapacity: '',
        operatingSystem: '',
      }));
      await loadAll();
    } catch (err) {
      setError((err as Error).message || 'Failed to create smartphone');
    }
  };

  const handleMarketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm(`Create mobile market "${marketForm.name}"?`)) return;
    try {
      await adminApi.createMarket(marketForm);
      showToast(`Market "${marketForm.name}" added.`);
      setMarketForm((prev) => ({ ...prev, name: '', address: '', description: '' }));
      await loadAll();
    } catch (err) {
      setError((err as Error).message || 'Failed to create market');
    }
  };

  const handleShopSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm(`Add publicly sourced shop "${shopForm.name}"?`)) return;
    try {
      await adminApi.createShop(shopForm);
      showToast(`Public shop directory entry "${shopForm.name}" added.`);
      setShopForm((prev) => ({ ...prev, name: '', floorOrUnit: '', publicAddress: '' }));
      await loadAll();
    } catch (err) {
      setError((err as Error).message || 'Failed to add public shop entry');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <Shield className="h-6 w-6 text-brand-600" />
            Mobile Area Internal Admin Dashboard
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Manage catalog specifications, international markets, publicly sourced shop entries, prices, and data providers.
          </p>
        </div>

        <button type="button" onClick={loadAll} className="ma-btn-secondary text-xs">
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Data
        </button>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedback}
        </div>
      )}

      {error && <ErrorState message={error} onRetry={loadAll} />}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3 dark:border-slate-800">
        {[
          { id: 'overview', label: 'Overview & Audit', icon: History },
          { id: 'prices', label: 'Update Market Prices', icon: DollarSign },
          { id: 'smartphones', label: 'Add Smartphone', icon: SmartphoneIcon },
          { id: 'brands', label: 'Add Brand', icon: Tag },
          { id: 'markets', label: 'Markets & Public Shops', icon: MapPin },
          { id: 'sources', label: 'Data Sources & Providers', icon: Database },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as AdminTab)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === item.id
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-navy-800 dark:text-slate-200 dark:hover:bg-navy-700'
            }`}
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </button>
        ))}
      </div>

      {loading && !overview ? (
        <LoadingState message="Loading admin metrics..." />
      ) : (
        <>
          {tab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {Object.entries(overview.counts).map(([key, val]) => (
                  <div key={key} className="ma-card p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {key}
                    </p>
                    <p className="mt-1 tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
                      {val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="ma-card p-5">
                  <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                    Recent Price History Records
                  </h2>
                  <div className="mt-3 max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                    {overview.recentHistory.map((h) => (
                      <div key={h.id} className="flex items-center justify-between py-2.5 text-xs">
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {h.smartphone.brand.name} {h.smartphone.model}
                          </p>
                          <p className="text-slate-500">
                            {h.market.name}, {h.market.city.name} · {h.dataSource.name}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="tabular-nums font-bold text-slate-900 dark:text-white">
                            {formatMoney(Number(h.priceAmount), h.currency)}
                          </p>
                          <p className="text-[11px] text-slate-400">{formatDateTime(h.recordedAt)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="ma-card p-5">
                  <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                    Administrator &amp; Auth Audit Logs
                  </h2>
                  <div className="mt-3 max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                    {overview.auditLogs.map((log) => (
                      <div key={log.id} className="flex items-center justify-between py-2.5 text-xs">
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {log.action} · {log.entityType}
                          </p>
                          <p className="text-slate-500">{log.user?.email || 'System'}</p>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(log.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'prices' && overview && (
            <form onSubmit={handlePriceSubmit} className="ma-card max-w-2xl space-y-4 p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Add / Update Regional Market Price (Broadcasts Real-Time Event)
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Smartphone</label>
                  <select
                    value={priceForm.smartphoneId}
                    onChange={(e) => setPriceForm({ ...priceForm, smartphoneId: e.target.value })}
                    className="ma-input"
                  >
                    {phones.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.brand?.name} {p.model}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Mobile Market</label>
                  <select
                    value={priceForm.marketId}
                    onChange={(e) => {
                      const mk = markets.find((m) => m.id === e.target.value);
                      setPriceForm({
                        ...priceForm,
                        marketId: e.target.value,
                        currency: mk?.city?.country?.currencyCode || priceForm.currency,
                      });
                    }}
                    className="ma-input"
                  >
                    {markets.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.city?.name}, {m.city?.country?.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Currency</label>
                  <select
                    value={priceForm.currency}
                    onChange={(e) =>
                      setPriceForm({ ...priceForm, currency: e.target.value as SupportedCurrency })
                    }
                    className="ma-input"
                  >
                    {['PKR', 'USD', 'GBP', 'AED', 'SAR', 'EUR', 'INR'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Price Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={priceForm.priceAmount}
                    onChange={(e) => setPriceForm({ ...priceForm, priceAmount: e.target.value })}
                    placeholder="e.g. 315000"
                    className="ma-input"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Storage / RAM Variant</label>
                  <input
                    type="text"
                    required
                    value={priceForm.variantLabel}
                    onChange={(e) => setPriceForm({ ...priceForm, variantLabel: e.target.value })}
                    className="ma-input"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Price Category</label>
                  <select
                    value={priceForm.priceCategory}
                    onChange={(e) =>
                      setPriceForm({ ...priceForm, priceCategory: e.target.value as PriceCategory })
                    }
                    className="ma-input"
                  >
                    <option value="OFFICIAL_RETAIL">Official Retail Price</option>
                    <option value="REGIONAL_RETAIL">Regional Retail Price</option>
                    <option value="ESTIMATED_MARKET">Estimated Market Price</option>
                    <option value="VERIFIED_MARKET">Verified Market Price</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Verification Status</label>
                  <select
                    value={priceForm.verificationStatus}
                    onChange={(e) =>
                      setPriceForm({
                        ...priceForm,
                        verificationStatus: e.target.value as VerificationStatus,
                      })
                    }
                    className="ma-input"
                  >
                    <option value="DEMONSTRATION">Demonstration Data</option>
                    <option value="VERIFIED">Verified</option>
                    <option value="ESTIMATED">Estimated</option>
                    <option value="UNVERIFIED">Unverified</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Data Source</label>
                  <select
                    value={priceForm.dataSourceId}
                    onChange={(e) => setPriceForm({ ...priceForm, dataSourceId: e.target.value })}
                    className="ma-input"
                  >
                    {overview.dataSources.map((ds) => (
                      <option key={ds.id} value={ds.id}>
                        {ds.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button type="submit" className="ma-btn-primary">
                Save Price &amp; Emit Real-Time Update
              </button>
            </form>
          )}

          {tab === 'smartphones' && (
            <form onSubmit={handleSmartphoneSubmit} className="ma-card max-w-3xl space-y-4 p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Add Smartphone Model &amp; Core Specifications
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Brand</label>
                  <select
                    value={phoneForm.brandId}
                    onChange={(e) => setPhoneForm({ ...phoneForm, brandId: e.target.value })}
                    className="ma-input"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Model Name</label>
                  <input
                    type="text"
                    required
                    value={phoneForm.model}
                    onChange={(e) => setPhoneForm({ ...phoneForm, model: e.target.value })}
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Screen Size</label>
                  <input
                    type="text"
                    value={phoneForm.screenSize}
                    onChange={(e) => setPhoneForm({ ...phoneForm, screenSize: e.target.value })}
                    placeholder="e.g. 6.7 inches"
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Processor</label>
                  <input
                    type="text"
                    value={phoneForm.processor}
                    onChange={(e) => setPhoneForm({ ...phoneForm, processor: e.target.value })}
                    placeholder="e.g. Snapdragon 8 Elite"
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">RAM</label>
                  <input
                    type="text"
                    value={phoneForm.ram}
                    onChange={(e) => setPhoneForm({ ...phoneForm, ram: e.target.value })}
                    placeholder="e.g. 12 GB"
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Storage</label>
                  <input
                    type="text"
                    value={phoneForm.storage}
                    onChange={(e) => setPhoneForm({ ...phoneForm, storage: e.target.value })}
                    placeholder="e.g. 256 GB / 512 GB"
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Main Camera</label>
                  <input
                    type="text"
                    value={phoneForm.mainCamera}
                    onChange={(e) => setPhoneForm({ ...phoneForm, mainCamera: e.target.value })}
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Battery Capacity</label>
                  <input
                    type="text"
                    value={phoneForm.batteryCapacity}
                    onChange={(e) => setPhoneForm({ ...phoneForm, batteryCapacity: e.target.value })}
                    className="ma-input"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Summary</label>
                <textarea
                  rows={2}
                  value={phoneForm.summary}
                  onChange={(e) => setPhoneForm({ ...phoneForm, summary: e.target.value })}
                  className="ma-input"
                />
              </div>
              <button type="submit" className="ma-btn-primary">
                Add Smartphone
              </button>
            </form>
          )}

          {tab === 'brands' && (
            <form onSubmit={handleBrandSubmit} className="ma-card max-w-2xl space-y-4 p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Add Smartphone Manufacturer
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Brand Name</label>
                  <input
                    type="text"
                    required
                    value={brandForm.name}
                    onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Country of Origin</label>
                  <input
                    type="text"
                    required
                    value={brandForm.countryOfOrigin}
                    onChange={(e) => setBrandForm({ ...brandForm, countryOfOrigin: e.target.value })}
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Founded Year</label>
                  <input
                    type="number"
                    value={brandForm.foundedYear}
                    onChange={(e) => setBrandForm({ ...brandForm, foundedYear: e.target.value })}
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Popular Series (comma separated)
                  </label>
                  <input
                    type="text"
                    value={brandForm.popularSeries}
                    onChange={(e) => setBrandForm({ ...brandForm, popularSeries: e.target.value })}
                    className="ma-input"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Company Description</label>
                <textarea
                  required
                  rows={2}
                  value={brandForm.description}
                  onChange={(e) => setBrandForm({ ...brandForm, description: e.target.value })}
                  className="ma-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Company History</label>
                <textarea
                  required
                  rows={2}
                  value={brandForm.history}
                  onChange={(e) => setBrandForm({ ...brandForm, history: e.target.value })}
                  className="ma-input"
                />
              </div>
              <button type="submit" className="ma-btn-primary">
                Save Brand
              </button>
            </form>
          )}

          {tab === 'markets' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <form onSubmit={handleMarketSubmit} className="ma-card space-y-4 p-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Add Regional Mobile Market
                </h2>
                <div>
                  <label className="mb-1 block text-xs font-semibold">City</label>
                  <select
                    value={marketForm.cityId}
                    onChange={(e) => setMarketForm({ ...marketForm, cityId: e.target.value })}
                    className="ma-input"
                  >
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}, {c.country?.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Market Name</label>
                  <input
                    type="text"
                    required
                    value={marketForm.name}
                    onChange={(e) => setMarketForm({ ...marketForm, name: e.target.value })}
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Public Address</label>
                  <input
                    type="text"
                    value={marketForm.address}
                    onChange={(e) => setMarketForm({ ...marketForm, address: e.target.value })}
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Description</label>
                  <textarea
                    rows={2}
                    value={marketForm.description}
                    onChange={(e) => setMarketForm({ ...marketForm, description: e.target.value })}
                    className="ma-input"
                  />
                </div>
                <button type="submit" className="ma-btn-primary">
                  Add Mobile Market
                </button>
              </form>

              <form onSubmit={handleShopSubmit} className="ma-card space-y-4 p-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Add Publicly Sourced Shop Directory Entry
                </h2>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Mobile Market</label>
                  <select
                    value={shopForm.marketId}
                    onChange={(e) => setShopForm({ ...shopForm, marketId: e.target.value })}
                    className="ma-input"
                  >
                    {markets.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.city?.name})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Public Shop Name</label>
                  <input
                    type="text"
                    required
                    value={shopForm.name}
                    onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Floor / Unit</label>
                  <input
                    type="text"
                    value={shopForm.floorOrUnit}
                    onChange={(e) => setShopForm({ ...shopForm, floorOrUnit: e.target.value })}
                    className="ma-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Public Source Attribution</label>
                  <input
                    type="text"
                    required
                    value={shopForm.dataSourceName}
                    onChange={(e) => setShopForm({ ...shopForm, dataSourceName: e.target.value })}
                    className="ma-input"
                  />
                </div>
                <button type="submit" className="ma-btn-primary">
                  Add Public Directory Entry
                </button>
              </form>
            </div>
          )}

          {tab === 'sources' && overview && (
            <div className="space-y-6">
              <div className="ma-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      Modular External Data Providers
                    </h2>
                    <p className="text-xs text-slate-500">
                      External providers activate only when valid API credentials are configured in backend environment variables.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await adminApi.syncExchangeRates();
                      showToast(res.message);
                    }}
                    className="ma-btn-secondary text-xs"
                  >
                    Sync Exchange Rates
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {overview.providers.map((prov) => (
                    <div
                      key={prov.slug}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4 dark:border-slate-800"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {prov.displayName}
                        </p>
                        <p className="text-xs text-slate-500">
                          Status: {prov.configured ? 'Configured' : 'Unconfigured (serving stored DB records)'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await adminApi.syncProvider(prov.slug);
                          showToast(res.message);
                          await loadAll();
                        }}
                        className="ma-btn-secondary text-xs"
                      >
                        Run Provider Sync
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
