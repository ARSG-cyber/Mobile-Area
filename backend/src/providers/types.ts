import { PriceCategory, VerificationStatus } from '@prisma/client';

export interface ExternalPriceRecord {
  brandName: string;
  model: string;
  marketSlug: string;
  variantLabel: string;
  currency: string;
  priceAmount: number;
  priceCategory: PriceCategory;
  verificationStatus: VerificationStatus;
  collectedAt: Date;
}

export interface ProviderSyncResult {
  providerSlug: string;
  status: 'SUCCESS' | 'UNCONFIGURED' | 'UNAVAILABLE' | 'ERROR';
  recordsProcessed: number;
  recordsUpdated: number;
  message: string;
  syncedAt: Date;
}

export interface MarketPriceProviderAdapter {
  readonly slug: string;
  readonly displayName: string;
  isConfigured(): boolean;
  fetchLatestPrices(): Promise<ExternalPriceRecord[]>;
}
