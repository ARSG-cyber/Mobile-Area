import { Link } from 'react-router-dom';

interface BrandLogoProps {
  compact?: boolean;
  showTagline?: boolean;
  inverted?: boolean;
  to?: string;
}

export function BrandLogo({
  compact = false,
  showTagline = false,
  inverted = false,
  to = '/',
}: BrandLogoProps) {
  return (
    <Link to={to} className="group inline-flex items-center gap-2.5 focus:outline-none">
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-charcoal to-obsidian text-white ring-1 ring-white/20 transition-transform duration-300 group-hover:scale-105">
        <svg viewBox="0 0 28 28" className="h-4.5 w-4.5" fill="none" aria-hidden="true">
          <rect x="6.5" y="3" width="11" height="22" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M15 16.5 L18 13.5 L20.2 15.2 L23.5 11"
            stroke="#A99AEF"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="23.5" cy="11" r="1.7" fill="#D6C8FF" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={`text-sm font-bold tracking-[0.06em] ${
              inverted ? 'text-white' : 'text-white'
            }`}
          >
            MOBILE <span className="text-lavender">AREA</span>
          </span>
          {showTagline && (
            <span className="mt-1 text-[10px] font-medium tracking-wide text-muted">
              Explore Phones. Compare Prices. Discover Markets.
            </span>
          )}
        </div>
      )}
    </Link>
  );
}
