import { PriceCategory, VerificationStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { emitPriceUpdated } from '../socket';
import { AppError } from '../utils/errors';
import { convertCurrencyAmount, getExchangeRatesMap } from './currencyService';

export type TrendRange = '7d' | '30d' | '3m' | '6m' | '1y';

export interface UpsertMarketPriceInput {
  smartphoneId: string;
  marketId: string;
  dataSourceId: string;
  currency: string;
  variantLabel: string;
  priceAmount: number;
  priceCategory: PriceCategory;
  verificationStatus: VerificationStatus;
  collectedAt?: Date;
}

export function getRangeStartDate(range: TrendRange): Date {
  const now = new Date();
  const d = new Date(now);
  switch (range) {
    case '7d':
      d.setDate(d.getDate() - 7);
      break;
    case '30d':
      d.setDate(d.getDate() - 30);
      break;
    case '3m':
      d.setMonth(d.getMonth() - 3);
      break;
    case '6m':
      d.setMonth(d.getMonth() - 6);
      break;
    case '1y':
      d.setFullYear(d.getFullYear() - 1);
      break;
  }
  return d;
}

export async function upsertMarketPrice(input: UpsertMarketPriceInput) {
  const collectedAt = input.collectedAt ?? new Date();

  const result = await prisma.$transaction(async (tx) => {
    const [smartphone, market, dataSource] = await Promise.all([
      tx.smartphone.findUnique({
        where: { id: input.smartphoneId },
        include: { brand: { select: { name: true } } },
      }),
      tx.mobileMarket.findUnique({
        where: { id: input.marketId },
        include: {
          city: {
            include: { country: true },
          },
        },
      }),
      tx.dataSource.findUnique({ where: { id: input.dataSourceId } }),
    ]);

    if (!smartphone) throw new AppError('Smartphone not found', 404, 'NOT_FOUND');
    if (!market) throw new AppError('Mobile market not found', 404, 'NOT_FOUND');
    if (!dataSource) throw new AppError('Data source not found', 404, 'NOT_FOUND');

    const existing = await tx.marketPrice.findUnique({
      where: {
        smartphoneId_marketId_variantLabel_priceCategory: {
          smartphoneId: input.smartphoneId,
          marketId: input.marketId,
          variantLabel: input.variantLabel,
          priceCategory: input.priceCategory,
        },
      },
    });

    let previousPriceAmount: number | null = null;
    if (existing) {
      previousPriceAmount = Number(existing.priceAmount);
    } else {
      const latestHistory = await tx.priceHistory.findFirst({
        where: {
          smartphoneId: input.smartphoneId,
          marketId: input.marketId,
          variantLabel: input.variantLabel,
        },
        orderBy: { recordedAt: 'desc' },
      });
      if (latestHistory) {
        previousPriceAmount = Number(latestHistory.priceAmount);
      }
    }

    const priceDifference =
      previousPriceAmount !== null ? Number((input.priceAmount - previousPriceAmount).toFixed(2)) : null;
    const percentageChange =
      previousPriceAmount !== null && previousPriceAmount > 0
        ? Number((((input.priceAmount - previousPriceAmount) / previousPriceAmount) * 100).toFixed(2))
        : null;

    const savedPrice = await tx.marketPrice.upsert({
      where: {
        smartphoneId_marketId_variantLabel_priceCategory: {
          smartphoneId: input.smartphoneId,
          marketId: input.marketId,
          variantLabel: input.variantLabel,
          priceCategory: input.priceCategory,
        },
      },
      update: {
        currency: input.currency,
        priceAmount: input.priceAmount,
        previousPriceAmount,
        priceDifference,
        percentageChange,
        verificationStatus: input.verificationStatus,
        dataSourceId: input.dataSourceId,
        collectedAt,
      },
      create: {
        smartphoneId: input.smartphoneId,
        marketId: input.marketId,
        dataSourceId: input.dataSourceId,
        currency: input.currency,
        variantLabel: input.variantLabel,
        priceAmount: input.priceAmount,
        previousPriceAmount,
        priceDifference,
        percentageChange,
        priceCategory: input.priceCategory,
        verificationStatus: input.verificationStatus,
        collectedAt,
      },
      include: {
        smartphone: { include: { brand: true } },
        market: { include: { city: { include: { state: true, country: true } } } },
        dataSource: true,
      },
    });

    await tx.priceHistory.create({
      data: {
        marketPriceId: savedPrice.id,
        smartphoneId: input.smartphoneId,
        marketId: input.marketId,
        dataSourceId: input.dataSourceId,
        currency: input.currency,
        variantLabel: input.variantLabel,
        priceAmount: input.priceAmount,
        priceCategory: input.priceCategory,
        verificationStatus: input.verificationStatus,
        recordedAt: collectedAt,
      },
    });

    await tx.dataSource.update({
      where: { id: input.dataSourceId },
      data: { lastSyncedAt: collectedAt, lastStatus: 'SUCCESS' },
    });

    return { savedPrice, smartphone, market, dataSource };
  });

  emitPriceUpdated({
    marketPriceId: result.savedPrice.id,
    smartphoneId: result.smartphone.id,
    smartphoneSlug: result.smartphone.slug,
    model: result.smartphone.model,
    brandName: result.smartphone.brand.name,
    marketId: result.market.id,
    marketName: result.market.name,
    cityName: result.market.city.name,
    countryName: result.market.city.country.name,
    variantLabel: result.savedPrice.variantLabel,
    currency: result.savedPrice.currency,
    priceAmount: Number(result.savedPrice.priceAmount),
    previousPriceAmount:
      result.savedPrice.previousPriceAmount !== null ? Number(result.savedPrice.previousPriceAmount) : null,
    priceDifference: result.savedPrice.priceDifference !== null ? Number(result.savedPrice.priceDifference) : null,
    percentageChange: result.savedPrice.percentageChange,
    priceCategory: result.savedPrice.priceCategory,
    verificationStatus: result.savedPrice.verificationStatus,
    dataSourceName: result.dataSource.name,
    collectedAt: result.savedPrice.collectedAt.toISOString(),
  });

  return result.savedPrice;
}

export async function formatPriceRecord(
  record: {
    id: string;
    smartphoneId: string;
    marketId: string;
    currency: string;
    variantLabel: string;
    priceAmount: unknown;
    previousPriceAmount: unknown;
    priceDifference: unknown;
    percentageChange: number | null;
    priceCategory: PriceCategory;
    verificationStatus: VerificationStatus;
    collectedAt: Date;
    smartphone?: unknown;
    market?: unknown;
    dataSource?: unknown;
  },
  targetCurrency?: string,
  ratesMap?: Awaited<ReturnType<typeof getExchangeRatesMap>>
) {
  const rates = ratesMap ?? (await getExchangeRatesMap());
  const nativeAmount = Number(record.priceAmount);
  const previousAmount = record.previousPriceAmount !== null ? Number(record.previousPriceAmount) : null;
  const diffAmount = record.priceDifference !== null ? Number(record.priceDifference) : null;

  const displayCurrency = targetCurrency || record.currency;
  const converted = convertCurrencyAmount(nativeAmount, record.currency, displayCurrency, rates);
  const convertedPrevious =
    previousAmount !== null ? convertCurrencyAmount(previousAmount, record.currency, displayCurrency, rates).amount : null;

  return {
    id: record.id,
    smartphoneId: record.smartphoneId,
    marketId: record.marketId,
    variantLabel: record.variantLabel,
    nativeCurrency: record.currency,
    nativePriceAmount: nativeAmount,
    previousNativePriceAmount: previousAmount,
    nativePriceDifference: diffAmount,
    percentageChange: record.percentageChange,
    displayCurrency: converted.currency,
    displayPriceAmount: converted.amount,
    previousDisplayPriceAmount: convertedPrevious,
    isConverted: converted.isConverted,
    exchangeRateUsed: converted.exchangeRateUsed,
    rateSource: converted.rateSource,
    isLiveExchangeRate: converted.isLiveApi,
    priceCategory: record.priceCategory,
    verificationStatus: record.verificationStatus,
    collectedAt: record.collectedAt.toISOString(),
    ...(record.smartphone ? { smartphone: record.smartphone } : {}),
    ...(record.market ? { market: record.market } : {}),
    ...(record.dataSource ? { dataSource: record.dataSource } : {}),
  };
}

export async function getMarketInsights(marketId?: string, targetCurrency?: string) {
  const whereBase = marketId ? { marketId } : {};
  const rates = await getExchangeRatesMap();

  const include = {
    smartphone: {
      include: {
        brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
      },
    },
    market: {
      include: {
        city: {
          include: {
            state: { select: { id: true, name: true } },
            country: { select: { id: true, name: true, code: true, currencyCode: true, flagEmoji: true } },
          },
        },
      },
    },
    dataSource: { select: { id: true, name: true, slug: true, isDemonstration: true } },
  };

  const [drops, increases, stable, recent, latestRecord] = await Promise.all([
    prisma.marketPrice.findMany({
      where: { ...whereBase, percentageChange: { lt: 0 } },
      orderBy: { percentageChange: 'asc' },
      take: 8,
      include,
    }),
    prisma.marketPrice.findMany({
      where: { ...whereBase, percentageChange: { gt: 0 } },
      orderBy: { percentageChange: 'desc' },
      take: 8,
      include,
    }),
    prisma.marketPrice.findMany({
      where: {
        ...whereBase,
        percentageChange: { gte: -0.5, lte: 0.5 },
      },
      orderBy: { collectedAt: 'desc' },
      take: 8,
      include,
    }),
    prisma.marketPrice.findMany({
      where: whereBase,
      orderBy: { collectedAt: 'desc' },
      take: 10,
      include,
    }),
    prisma.marketPrice.findFirst({
      orderBy: { collectedAt: 'desc' },
      select: { collectedAt: true },
    }),
  ]);

  const [biggestDrops, biggestIncreases, stablePrices, recentlyUpdated] = await Promise.all([
    Promise.all(drops.map((r) => formatPriceRecord(r, targetCurrency, rates))),
    Promise.all(increases.map((r) => formatPriceRecord(r, targetCurrency, rates))),
    Promise.all(stable.map((r) => formatPriceRecord(r, targetCurrency, rates))),
    Promise.all(recent.map((r) => formatPriceRecord(r, targetCurrency, rates))),
  ]);

  return {
    biggestDrops,
    biggestIncreases,
    stablePrices,
    recentlyUpdated,
    lastSuccessfulUpdateAt: latestRecord?.collectedAt.toISOString() ?? null,
  };
}
