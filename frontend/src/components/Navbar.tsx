import { useEffect, useRef, useState } from 'react';
import {
  GitCompare,
  Heart,
  Home,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Radio,
  Search,
  Settings,
  Shield,
  Smartphone,
  Sun,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import { useSocket } from '../context/SocketContext';
import { useTheme } from '../context/ThemeContext';
import { searchApi } from '../services/api';
import type { SearchResults, SupportedCurrency } from '../types';
import { formatMoney } from '../utils/formatters';
import { BrandLogo } from './BrandLogo';

const CURRENCIES: SupportedCurrency[] = ['PKR', 'USD', 'GBP', 'AED', 'SAR', 'EUR', 'INR'];

const NAV_LINKS = [
  { to: '/smartphones', label: 'Smartphones' },
  { to: '/brands', label: 'Brands' },
  { to: '/markets', label: 'Markets' },
  { to: '/compare', label: 'Compare' },
  { to: '/trends', label: 'Trends' },
];

export function Navbar() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { region, currency, setCurrency, openSelector, compareIds } = useMarket();
  const { user, logout } = useAuth();
  const { isConnected, latestEvent, dismissLatest } = useSocket();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [autocomplete, setAutocomplete] = useState<SearchResults | null>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setAutocomplete(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await searchApi.search(q, true);
        setAutocomplete(res);
      } catch {
        setAutocomplete(null);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const hasResults =
    autocomplete &&
    (autocomplete.smartphones.length > 0 ||
      autocomplete.brands.length > 0 ||
      autocomplete.markets.length > 0 ||
      autocomplete.cities.length > 0);

  return (
    <>
      <header className="sticky top-0 z-40 bg-obsidian/90 px-3 py-2.5 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl border border-white/10 bg-charcoal/80 px-4 py-2.5 shadow-glass">
          {/* Left: Minimal Brand Wordmark */}
          <div className="flex items-center gap-7">
            <BrandLogo />
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide transition-colors ${
                      isActive
                        ? 'bg-white/15 text-white'
                        : 'text-muted hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  {link.label}
                  {link.to === '/compare' && compareIds.length > 0 && (
                    <span className="rounded-full bg-lavender px-1.5 py-0.5 text-[10px] font-bold leading-none text-obsidian">
                      {compareIds.length}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right: Compact Utility Controls */}
          <div className="flex items-center gap-2">
            {/* Market Selector Pill */}
            <button
              type="button"
              onClick={openSelector}
              className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/90 transition-colors hover:border-lavender/50 hover:bg-white/10 sm:inline-flex"
              title="Select Country & Mobile Market"
            >
              <MapPin className="h-3.5 w-3.5 text-lavender" />
              <span className="max-w-[125px] truncate">
                {region.marketName
                  ? `${region.countryFlag || ''} ${region.marketName}`
                  : 'Global Markets'}
              </span>
            </button>

            {/* Currency Selector */}
            <select
              aria-label="Currency selector"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
              className="hidden rounded-full border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white/90 focus:border-lavender focus:outline-none sm:block"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c} className="bg-obsidian text-white">
                  {c}
                </option>
              ))}
            </select>

            {/* Search Icon Trigger */}
            <div ref={searchBoxRef} className="relative">
              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                aria-label="Global search"
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-white"
              >
                <Search className="h-4 w-4" />
              </button>

              {searchOpen && (
                <div className="ma-glass absolute right-0 top-11 z-50 w-80 p-3 sm:w-96">
                  <form onSubmit={handleSearchSubmit} className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
                    <input
                      autoFocus
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search phones, chipsets, brands, markets..."
                      className="w-full rounded-xl border border-white/15 bg-obsidian/90 py-2 pl-9 pr-3 text-xs text-white placeholder:text-muted focus:border-lavender focus:outline-none"
                    />
                  </form>

                  {autocomplete && (
                    <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                      {!hasResults ? (
                        <p className="px-2 py-2 text-xs text-muted">
                          No matches for &ldquo;{autocomplete.query}&rdquo;
                        </p>
                      ) : (
                        <>
                          {autocomplete.smartphones.map((phone) => (
                            <button
                              key={phone.id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                navigate(`/smartphones/${phone.slug}`);
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs hover:bg-white/10"
                            >
                              <span className="font-medium text-white">
                                {phone.brand?.name} {phone.model}
                              </span>
                              <span className="text-[10px] text-lavender-soft">Phone</span>
                            </button>
                          ))}
                          {autocomplete.brands.map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                navigate(`/brands/${b.slug}`);
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs hover:bg-white/10"
                            >
                              <span className="font-medium text-white">{b.name}</span>
                              <span className="text-[10px] text-muted">Brand</span>
                            </button>
                          ))}
                          {autocomplete.markets.map((mk) => (
                            <button
                              key={mk.id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                navigate(`/markets/${mk.slug}`);
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs hover:bg-white/10"
                            >
                              <span className="font-medium text-white">
                                {mk.name}, {mk.city?.name}
                              </span>
                              <span className="text-[10px] text-gain">Market</span>
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
                            }}
                            className="w-full rounded-xl bg-lavender/20 py-2 text-center text-xs font-semibold text-lavender-soft hover:bg-lavender/30"
                          >
                            View all results
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark mode"
              className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-white"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Live socket pulse */}
            <span
              title={isConnected ? 'Real-time market stream live' : 'Reconnecting'}
              className={`hidden h-2 w-2 rounded-full md:inline-block ${
                isConnected ? 'bg-gain' : 'bg-white/25'
              }`}
            />

            {/* Profile / Login Pill (matching reference image) */}
            <div className="relative">
              {user ? (
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
                >
                  <User className="h-3.5 w-3.5 text-lavender" />
                  <span className="hidden md:inline">{user.fullName.split(' ')[0]}</span>
                </button>
              ) : (
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
                >
                  <span>Login</span>
                </Link>
              )}

              {userMenuOpen && user && (
                <div
                  onMouseLeave={() => setUserMenuOpen(false)}
                  className="ma-glass absolute right-0 top-11 z-50 w-56 p-1.5"
                >
                  <div className="border-b border-white/10 px-3 py-2">
                    <p className="truncate text-xs font-semibold text-white">{user.fullName}</p>
                    <p className="truncate text-[11px] text-muted">{user.email}</p>
                  </div>
                  <Link
                    to="/account"
                    onClick={() => setUserMenuOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-white/90 hover:bg-white/10"
                  >
                    <Settings className="h-3.5 w-3.5 text-lavender" />
                    Preferences &amp; Favorites
                  </Link>
                  {user.role === 'ADMIN' && (
                    <Link
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-lavender-soft hover:bg-white/10"
                    >
                      <Shield className="h-3.5 w-3.5" />
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setUserMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-loss hover:bg-white/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 hover:bg-white/10 lg:hidden"
              aria-label="Toggle mobile menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="ma-glass mx-auto mt-2 max-w-7xl p-4 lg:hidden">
            <div className="mb-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openSelector();
                }}
                className="flex flex-1 items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <MapPin className="h-3.5 w-3.5 text-lavender" />
                  {region.marketName || 'Select Market'}
                </span>
                <span className="text-lavender">Change</span>
              </button>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
                className="rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs font-semibold text-white"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <NavLink
                to="/"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-xs font-medium text-white hover:bg-white/10"
              >
                Home
              </NavLink>
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2 text-xs font-medium text-white hover:bg-white/10"
                >
                  {link.label}
                </NavLink>
              ))}
              <Link
                to="/account"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-lavender-soft hover:bg-white/10"
              >
                <Heart className="h-3.5 w-3.5" /> Favorites
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Smooth Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-3 left-3 right-3 z-40 flex items-center justify-around rounded-2xl border border-white/15 bg-obsidian/90 px-2 py-2 backdrop-blur-xl shadow-cinematic lg:hidden"
      >
        {[
          { to: '/', label: 'Home', icon: Home },
          { to: '/smartphones', label: 'Phones', icon: Smartphone },
          { to: '/markets', label: 'Markets', icon: MapPin },
          { to: '/compare', label: 'Compare', icon: GitCompare },
          { to: '/trends', label: 'Trends', icon: TrendingUp },
        ].map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-medium transition-colors ${
                isActive ? 'text-lavender' : 'text-muted hover:text-white'
              }`
            }
          >
            <item.icon className="h-4 w-4" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Real-Time Socket.IO Toast */}
      {latestEvent && (
        <div className="ma-glass fixed bottom-20 right-4 z-50 max-w-sm p-4 lg:bottom-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lavender/20 text-lavender">
                <Radio className="h-4 w-4 animate-pulse" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-lavender">
                  Live Market Update
                </p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {latestEvent.brandName} {latestEvent.model}
                </p>
                <p className="text-xs text-muted">
                  {latestEvent.marketName}:{' '}
                  <strong className="tabular-nums text-white">
                    {formatMoney(latestEvent.priceAmount, latestEvent.currency)}
                  </strong>
                </p>
                <Link
                  to={`/smartphones/${latestEvent.smartphoneSlug}`}
                  onClick={dismissLatest}
                  className="mt-1.5 inline-block text-xs font-semibold text-lavender-soft hover:underline"
                >
                  Inspect price →
                </Link>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissLatest}
              className="text-muted hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
