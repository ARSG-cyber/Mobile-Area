import type { PriceCategory, VerificationStatus } from '../types';

export function formatMoney(amount: number, currency: string): string {
  const decimals = currency === 'PKR' || currency === 'INR' ? 0 : 2;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

export function formatCategoryLabel(category: PriceCategory): string {
  switch (category) {
    case 'OFFICIAL_RETAIL':
      return 'Official Retail';
    case 'REGIONAL_RETAIL':
      return 'Regional Retail';
    case 'VERIFIED_MARKET':
      return 'Verified Market';
    case 'ESTIMATED_MARKET':
    default:
      return 'Estimated Market';
  }
}

export function formatVerificationLabel(status: VerificationStatus): {
  label: string;
  tone: 'emerald' | 'blue' | 'amber' | 'slate';
} {
  switch (status) {
    case 'VERIFIED':
      return { label: 'Verified Price', tone: 'emerald' };
    case 'ESTIMATED':
      return { label: 'Estimated', tone: 'blue' };
    case 'DEMONSTRATION':
      return { label: 'Demonstration Data', tone: 'amber' };
    case 'UNVERIFIED':
    default:
      return { label: 'Unverified', tone: 'slate' };
  }
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Not recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not recorded';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return 'Not available';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not available';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
