import { prisma } from '../config/database';
import { SUPPORTED_CURRENCIES } from '../providers/exchangeRateProvider';

export interface RateMap {
  [currency: string]: {
    rate: number;
    sourceName: string;
    isLiveApi: boolean;
    updatedAt: string;
  };
}

export async function getExchangeRatesMap(): Promise<RateMap> {
  const rows = await prisma.exchangeRate.findMany({
    where: { baseCurrency: 'USD' },
  });

  const map: RateMap = {
    USD: {
      rate: 1,
      sourceName: 'Base Currency',
      isLiveApi: false,
      updatedAt: new Date().toISOString(),
    },
  };

  for (const row of rows) {
    map[row.targetCurrency] = {
      rate: Number(row.rate),
      sourceName: row.sourceName,
      isLiveApi: row.isLiveApi,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  return map;
}

export function convertCurrencyAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: RateMap
): {
  amount: number;
  currency: string;
  isConverted: boolean;
  exchangeRateUsed: number | null;
  rateSource: string | null;
  isLiveApi: boolean;
} {
  if (fromCurrency === toCurrency) {
    return {
      amount: Number(amount.toFixed(2)),
      currency: toCurrency,
      isConverted: false,
      exchangeRateUsed: 1,
      rateSource: null,
      isLiveApi: false,
    };
  }

  const fromRate = rates[fromCurrency]?.rate;
  const toRateInfo = rates[toCurrency];
  if (!fromRate || !toRateInfo) {
    return {
      amount: Number(amount.toFixed(2)),
      currency: fromCurrency,
      isConverted: false,
      exchangeRateUsed: null,
      rateSource: null,
      isLiveApi: false,
    };
  }

  const amountInUsd = amount / fromRate;
  const converted = amountInUsd * toRateInfo.rate;
  const effectiveRate = toRateInfo.rate / fromRate;

  return {
    amount: Number(converted.toFixed(2)),
    currency: toCurrency,
    isConverted: true,
    exchangeRateUsed: Number(effectiveRate.toFixed(6)),
    rateSource: toRateInfo.sourceName,
    isLiveApi: toRateInfo.isLiveApi,
  };
}

export function isSupportedCurrency(code: string): boolean {
  return (SUPPORTED_CURRENCIES as readonly string[]).includes(code.toUpperCase());
}
