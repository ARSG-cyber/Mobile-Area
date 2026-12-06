import { useState } from 'react';
import { Check, Heart, MapPin, Settings, Shield, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/api';
import type { SupportedCurrency } from '../types';

const CURRENCIES: SupportedCurrency[] = ['PKR', 'USD', 'GBP', 'AED', 'SAR', 'EUR', 'INR'];

export function AccountPage() {
  const { user, favorites, toggleSmartphoneFavorite, toggleMarketFavorite } = useAuth();
  const { region, currency, setCurrency, openSelector } = useMarket();
  const { theme, setTheme } = useTheme();
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSavePrefs = async () => {
    if (!user) return;
    await userApi.updatePreferences({
      preferredCurrency: currency,
      preferredCountryId: region.countryId,
      preferredStateId: region.stateId,
      preferredCityId: region.cityId,
      preferredMarketId: region.marketId,
      theme,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const phoneFavorites = favorites.filter((f) => f.smartphone);
  const marketFavorites = favorites.filter((f) => f.market);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Preferences &amp; Saved Items
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {user ? `Signed in as ${user.fullName} (${user.email})` : 'Local guest preferences'}
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <Link to="/admin" className="ma-btn-primary text-xs">
            <Shield className="h-4 w-4" />
            Open Admin Dashboard
          </Link>
        )}
      </div>

      {/* Preferences Card */}
      <div className="ma-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
          <Settings className="h-5 w-5 text-brand-600" />
          Regional &amp; Display Preferences
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Preferred Region / Mobile Market
            </label>
            <button
              type="button"
              onClick={openSelector}
              className="ma-input flex items-center justify-between text-left"
            >
              <span className="truncate">
                {region.marketName ? `${region.marketName}, ${region.cityName}` : 'Global View'}
              </span>
              <MapPin className="h-4 w-4 shrink-0 text-brand-600" />
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Preferred Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
              className="ma-input"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Appearance Mode
            </label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
              className="ma-input"
            >
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3">
          {user ? (
            <button type="button" onClick={handleSavePrefs} className="ma-btn-primary text-xs">
              <Check className="h-4 w-4" />
              Save to Account
            </button>
          ) : (
            <Link to="/auth" className="ma-btn-primary text-xs">
              Sign in to sync across devices
            </Link>
          )}
          {savedNotice && (
            <span className="text-xs font-semibold text-emerald-600">
              Preferences saved to PostgreSQL.
            </span>
          )}
        </div>
      </div>

      {/* Favorites */}
      {!user ? (
        <EmptyState
          title="Sign in to view saved favorites"
          description="Create a free Mobile Area account to bookmark favorite smartphones and regional mobile markets."
          action={
            <Link to="/auth" className="ma-btn-primary">
              Sign In / Register
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="ma-card p-5">
            <h3 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-white">
              <Heart className="h-4 w-4 text-rose-500" />
              Favorite Smartphones ({phoneFavorites.length})
            </h3>
            {phoneFavorites.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No favorite smartphones saved yet.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {phoneFavorites.map((fav) => (
                  <div key={fav.id} className="flex items-center justify-between py-2.5">
                    <Link
                      to={`/smartphones/${fav.smartphone?.slug}`}
                      className="text-sm font-semibold text-slate-900 hover:text-brand-600 dark:text-white"
                    >
                      {fav.smartphone?.brand?.name} {fav.smartphone?.model}
                    </Link>
                    <button
                      type="button"
                      onClick={() => fav.smartphoneId && toggleSmartphoneFavorite(fav.smartphoneId)}
                      className="text-slate-400 hover:text-rose-600"
                      aria-label="Remove favorite"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="ma-card p-5">
            <h3 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-white">
              <MapPin className="h-4 w-4 text-brand-600" />
              Favorite Markets ({marketFavorites.length})
            </h3>
            {marketFavorites.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No favorite markets saved yet.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {marketFavorites.map((fav) => (
                  <div key={fav.id} className="flex items-center justify-between py-2.5">
                    <Link
                      to={`/markets/${fav.market?.slug}`}
                      className="text-sm font-semibold text-slate-900 hover:text-brand-600 dark:text-white"
                    >
                      {fav.market?.name}, {fav.market?.city?.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => fav.marketId && toggleMarketFavorite(fav.marketId)}
                      className="text-slate-400 hover:text-rose-600"
                      aria-label="Remove favorite market"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
