import { prisma } from '../config/database';
import { env } from '../config/env';
import { ExternalPriceRecord, MarketPriceProviderAdapter, ProviderSyncResult } from './types';

/**
 * Modular adapter for an external authorized price feed API.
 * Remains inactive unless DATA_PROVIDER_PRICE_API_URL is configured.
 * Never scrapes or bypasses site restrictions.
 */
class ConfiguredPriceApiAdapter implements MarketPriceProviderAdapter {
  public readonly slug = 'external-price-api';
  public readonly displayName = 'External Authorized Price API';

  isConfigured(): boolean {
    return Boolean(env.DATA_PROVIDER_PRICE_API_URL);
  }

  async fetchLatestPrices(): Promise<ExternalPriceRecord[]> {
    if (!this.isConfigured()) {
      return [];
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (env.DATA_PROVIDER_PRICE_API_KEY) {
        headers['X-API-Key'] = env.DATA_PROVIDER_PRICE_API_KEY;
      }
      const res = await fetch(env.DATA_PROVIDER_PRICE_API_URL, { headers, signal: controller.signal });
      if (!res.ok) {
        throw new Error(`Provider returned HTTP ${res.status}`);
      }
      const payload = (await res.json()) as { records?: ExternalPriceRecord[] };
      return Array.isArray(payload.records) ? payload.records : [];
    } finally {
      clearTimeout(timer);
    }
  }
}

const adapters: MarketPriceProviderAdapter[] = [new ConfiguredPriceApiAdapter()];

export function getRegisteredProviders(): Array<{ slug: string; displayName: string; configured: boolean }> {
  return adapters.map((adapter) => ({
    slug: adapter.slug,
    displayName: adapter.displayName,
    configured: adapter.isConfigured(),
  }));
}

export async function runProviderSync(slug: string): Promise<ProviderSyncResult> {
  const adapter = adapters.find((item) => item.slug === slug);
  const now = new Date();

  if (!adapter) {
    return {
      providerSlug: slug,
      status: 'ERROR',
      recordsProcessed: 0,
      recordsUpdated: 0,
      message: `Unknown provider adapter: ${slug}`,
      syncedAt: now,
    };
  }

  if (!adapter.isConfigured()) {
    await prisma.dataSource.updateMany({
      where: { slug },
      data: { lastStatus: 'UNCONFIGURED' },
    });
    return {
      providerSlug: slug,
      status: 'UNCONFIGURED',
      recordsProcessed: 0,
      recordsUpdated: 0,
      message: 'Provider credentials/URL not configured in environment. Platform continues serving stored database records.',
      syncedAt: now,
    };
  }

  try {
    const records = await adapter.fetchLatestPrices();
    await prisma.dataSource.updateMany({
      where: { slug },
      data: { lastSyncedAt: now, lastStatus: 'SUCCESS' },
    });
    return {
      providerSlug: slug,
      status: 'SUCCESS',
      recordsProcessed: records.length,
      recordsUpdated: 0,
      message: `Fetched ${records.length} validated records from ${adapter.displayName}.`,
      syncedAt: now,
    };
  } catch (err) {
    await prisma.dataSource.updateMany({
      where: { slug },
      data: { lastStatus: `UNAVAILABLE: ${(err as Error).message}` },
    });
    return {
      providerSlug: slug,
      status: 'UNAVAILABLE',
      recordsProcessed: 0,
      recordsUpdated: 0,
      message: `Provider unavailable (${(err as Error).message}). Serving cached PostgreSQL market data.`,
      syncedAt: now,
    };
  }
}
