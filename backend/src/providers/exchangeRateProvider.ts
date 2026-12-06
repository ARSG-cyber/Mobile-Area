import { z } from 'zod';
import { prisma } from '../config/database';
import { env } from '../config/env';

export const SUPPORTED_CURRENCIES = ['PKR', 'USD', 'GBP', 'AED', 'SAR', 'EUR', 'INR'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

const externalRatesResponseSchema = z.object({
  rates: z.record(z.string(), z.number().positive()),
});

export interface ExchangeSyncStatus {
  usedLiveApi: boolean;
  message: string;
  updatedAt: Date;
}

/**
 * Syncs exchange rates from a configured external exchange-rate API.
 * Falls back gracefully to previously stored PostgreSQL rates when
 * no provider is configured or the external API is unavailable.
 */
export async function syncExchangeRatesFromProvider(): Promise<ExchangeSyncStatus> {
  if (!env.EXCHANGE_RATE_API_URL) {
    return {
      usedLiveApi: false,
      message: 'External exchange-rate API not configured; using stored database reference rates.',
      updatedAt: new Date(),
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (env.EXCHANGE_RATE_API_KEY) {
      headers['Authorization'] = `Bearer ${env.EXCHANGE_RATE_API_KEY}`;
    }

    const response = await fetch(env.EXCHANGE_RATE_API_URL, {
      headers,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const json = await response.json();
    const parsed = externalRatesResponseSchema.safeParse(json);
    if (!parsed.success) {
      throw new Error('Unexpected exchange-rate API response schema');
    }

    const now = new Date();
    for (const currency of SUPPORTED_CURRENCIES) {
      const rate = parsed.data.rates[currency];
      if (rate && rate > 0) {
        await prisma.exchangeRate.upsert({
          where: {
            baseCurrency_targetCurrency: {
              baseCurrency: 'USD',
              targetCurrency: currency,
            },
          },
          update: {
            rate,
            sourceName: 'Configured Exchange Rate API',
            isLiveApi: true,
          },
          create: {
            baseCurrency: 'USD',
            targetCurrency: currency,
            rate,
            sourceName: 'Configured Exchange Rate API',
            isLiveApi: true,
          },
        });
      }
    }

    return {
      usedLiveApi: true,
      message: 'Exchange rates updated from configured external provider.',
      updatedAt: now,
    };
  } catch (err) {
    console.warn('Exchange rate provider unavailable, keeping cached DB rates:', (err as Error).message);
    return {
      usedLiveApi: false,
      message: 'External exchange-rate API unavailable; using previously stored database rates.',
      updatedAt: new Date(),
    };
  }
}
