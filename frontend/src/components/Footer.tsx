import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-obsidian pb-20 text-white lg:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo showTagline />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
              International smartphone specifications, regional market intelligence, and historical price tracking across global trading hubs — engineered alongside the Mobile Area Android app.
            </p>
            <div className="mt-5 rounded-2xl border border-white/10 bg-charcoal p-4 text-xs leading-relaxed text-muted">
              <span className="font-semibold text-lavender-soft">Transparency Notice:</span> Seeded price records are explicitly marked <em>Demonstration Data</em>. Mobile Area is an informational intelligence platform, not an online store or seller marketplace.
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-lavender-soft">
              Explore
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li>
                <Link to="/smartphones" className="transition-colors hover:text-white">
                  Smartphones
                </Link>
              </li>
              <li>
                <Link to="/brands" className="transition-colors hover:text-white">
                  Manufacturers
                </Link>
              </li>
              <li>
                <Link to="/markets" className="transition-colors hover:text-white">
                  Global Markets
                </Link>
              </li>
              <li>
                <Link to="/compare" className="transition-colors hover:text-white">
                  Compare Devices
                </Link>
              </li>
              <li>
                <Link to="/trends" className="transition-colors hover:text-white">
                  Price Trends
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-lavender-soft">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li>
                <Link to="/account" className="transition-colors hover:text-white">
                  Preferences &amp; Favorites
                </Link>
              </li>
              <li>
                <Link to="/auth" className="transition-colors hover:text-white">
                  Sign In / Register
                </Link>
              </li>
              <li>
                <Link to="/search" className="transition-colors hover:text-white">
                  Global Search
                </Link>
              </li>
              <li>
                <Link to="/admin" className="transition-colors hover:text-white">
                  Administrator Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-muted sm:flex-row">
          <p>&copy; {new Date().getFullYear()} MOBILE AREA — Explore Phones. Compare Prices. Discover Markets.</p>
          <p>Web &amp; Android Unified Design System</p>
        </div>
      </div>
    </footer>
  );
}
