import { Router, Request, Response, NextFunction } from 'express';
import { PriceCategory, Prisma, VerificationStatus } from '@prisma/client';
import { prisma } from '../config/database';
import {
  formatPriceRecord,
  getMarketInsights,
  getRangeStartDate,
  TrendRange,
} from '../services/priceService';
import { convertCurrencyAmount, getExchangeRatesMap } from '../services/currencyService';
import { SUPPORTED_CURRENCIES } from '../providers/exchangeRateProvider';

const router = Router();

router.get('/currencies', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rates = await getExchangeRatesMap();
    res.json({
      success: true,
      data: {
        supported: SUPPORTED_CURRENCIES,
        rates,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/drops', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const marketId = typeof req.query.marketId === 'string' && req.query.marketId ? req.query.marketId : undefined;
    const currency = typeof req.query.currency === 'string' && req.query.currency ? req.query.currency.toUpperCase() : undefined;

    const insights = await getMarketInsights(marketId, currency);
    res.json({
      success: true,
      data: insights,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/trends', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rangeParam = typeof req.query.range === 'string' ? req.query.range : '30d';
    const validRanges: TrendRange[] = ['7d', '30d', '3m', '6m', '1y'];
    const range: TrendRange = validRanges.includes(rangeParam as TrendRange) ? (rangeParam as TrendRange) : '30d';
    const startDate = getRangeStartDate(range);

    let smartphoneId = typeof req.query.smartphoneId === 'string' && req.query.smartphoneId ? req.query.smartphoneId : undefined;
    const marketId = typeof req.query.marketId === 'string' && req.query.marketId ? req.query.marketId : undefined;
    const compareRaw = typeof req.query.compareMarketIds === 'string' ? req.query.compareMarketIds : '';
    const compareMarketIds = compareRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const targetCurrency = typeof req.query.currency === 'string' && req.query.currency ? req.query.currency.toUpperCase() : undefined;

    if (!smartphoneId) {
      const defaultPhone = await prisma.smartphone.findFirst({
        where: { isTrending: true },
        orderBy: { releaseDate: 'desc' },
        select: { id: true },
      });
      smartphoneId = defaultPhone?.id;
    }

    if (!smartphoneId) {
      res.json({
        success: true,
        data: { smartphone: null, range, seriesMeta: [], points: [], summary: null },
      });
      return;
    }

    const smartphone = await prisma.smartphone.findUnique({
      where: { id: smartphoneId },
      include: { brand: { select: { id: true, name: true, slug: true } } },
    });

    const requestedMarketIds = Array.from(
      new Set([...(marketId ? [marketId] : []), ...compareMarketIds])
    );

    const historyWhere: Prisma.PriceHistoryWhereInput = {
      smartphoneId,
      recordedAt: { gte: startDate },
      ...(requestedMarketIds.length > 0 ? { marketId: { in: requestedMarketIds } } : {}),
    };

    const [historyRows, rates] = await Promise.all([
      prisma.priceHistory.findMany({
        where: historyWhere,
        orderBy: { recordedAt: 'asc' },
        include: {
          market: {
            include: {
              city: {
                include: { country: true },
              },
            },
          },
          dataSource: { select: { name: true, isDemonstration: true } },
        },
      }),
      getExchangeRatesMap(),
    ]);

    const seriesMap = new Map<
      string,
      {
        key: string;
        marketId: string;
        marketName: string;
        cityName: string;
        countryName: string;
        nativeCurrency: string;
        displayCurrency: string;
        isConverted: boolean;
        points: number[];
      }
    >();

    const dateBuckets = new Map<string, Record<string, string | number>>();

    for (const row of historyRows) {
      const key = `market_${row.marketId}`;
      const displayCurrency = targetCurrency || row.currency;
      const converted = convertCurrencyAmount(Number(row.priceAmount), row.currency, displayCurrency, rates);

      if (!seriesMap.has(key)) {
        if (seriesMap.size >= 4 && requestedMarketIds.length === 0) {
          continue;
        }
        seriesMap.set(key, {
          key,
          marketId: row.marketId,
          marketName: row.market.name,
          cityName: row.market.city.name,
          countryName: row.market.city.country.name,
          nativeCurrency: row.currency,
          displayCurrency: converted.currency,
          isConverted: converted.isConverted,
          points: [],
        });
      }

      const meta = seriesMap.get(key)!;
      meta.points.push(converted.amount);

      const dateKey = row.recordedAt.toISOString().slice(0, 10);
      if (!dateBuckets.has(dateKey)) {
        const label = row.recordedAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        dateBuckets.set(dateKey, { date: dateKey, label });
      }
      const bucket = dateBuckets.get(dateKey)!;
      bucket[key] = converted.amount;
      bucket[`${key}_native`] = Number(row.priceAmount);
      bucket[`${key}_currency`] = row.currency;
    }

    const points = Array.from(dateBuckets.values()).sort((a, b) =>
      String(a.date).localeCompare(String(b.date))
    );

    const seriesMeta = Array.from(seriesMap.values()).map((s) => {
      const first = s.points[0] ?? null;
      const last = s.points[s.points.length - 1] ?? null;
      const changePercent =
        first && last && first > 0 ? Number((((last - first) / first) * 100).toFixed(2)) : 0;
      return {
        key: s.key,
        marketId: s.marketId,
        marketName: s.marketName,
        cityName: s.cityName,
        countryName: s.countryName,
        nativeCurrency: s.nativeCurrency,
        displayCurrency: s.displayCurrency,
        isConverted: s.isConverted,
        firstPrice: first,
        currentPrice: last,
        changePercent,
      };
    });

    res.json({
      success: true,
      data: {
        smartphone,
        range,
        seriesMeta,
        points,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const smartphoneId = typeof req.query.smartphoneId === 'string' ? req.query.smartphoneId : undefined;
    const marketId = typeof req.query.marketId === 'string' ? req.query.marketId : undefined;
    const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
    const countryId = typeof req.query.countryId === 'string' ? req.query.countryId : undefined;
    const category = typeof req.query.category === 'string' ? (req.query.category as PriceCategory) : undefined;
    const status = typeof req.query.verificationStatus === 'string' ? (req.query.verificationStatus as VerificationStatus) : undefined;
    const currency = typeof req.query.currency === 'string' ? req.query.currency.toUpperCase() : undefined;

    const where: Prisma.MarketPriceWhereInput = {
      ...(smartphoneId ? { smartphoneId } : {}),
      ...(marketId ? { marketId } : {}),
      ...(category ? { priceCategory: category } : {}),
      ...(status ? { verificationStatus: status } : {}),
      ...(cityId || countryId
        ? {
            market: {
              ...(cityId ? { cityId } : {}),
              ...(countryId ? { city: { countryId } } : {}),
            },
          }
        : {}),
    };

    const [total, rows, rates] = await Promise.all([
      prisma.marketPrice.count({ where }),
      prisma.marketPrice.findMany({
        where,
        skip,
        take: limit,
        orderBy: { collectedAt: 'desc' },
        include: {
          smartphone: { include: { brand: { select: { id: true, name: true, slug: true } } } },
          market: {
            include: {
              city: {
                include: { state: true, country: true },
              },
            },
          },
          dataSource: { select: { id: true, name: true, slug: true, isDemonstration: true } },
        },
      }),
      getExchangeRatesMap(),
    ]);

    const data = await Promise.all(rows.map((r) => formatPriceRecord(r, currency, rates)));

    res.json({
      success: true,
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:smartphoneId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { smartphoneId } = req.params;
    const currency = typeof req.query.currency === 'string' ? req.query.currency.toUpperCase() : undefined;

    const [rows, rates] = await Promise.all([
      prisma.marketPrice.findMany({
        where: { smartphoneId },
        orderBy: { collectedAt: 'desc' },
        include: {
          market: {
            include: {
              city: { include: { state: true, country: true } },
            },
          },
          dataSource: true,
        },
      }),
      getExchangeRatesMap(),
    ]);

    const data = await Promise.all(rows.map((r) => formatPriceRecord(r, currency, rates)));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

export default router;
