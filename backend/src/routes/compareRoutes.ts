import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../utils/errors';
import { formatPriceRecord } from '../services/priceService';
import { getExchangeRatesMap } from '../services/currencyService';

const router = Router();

const SPEC_DIFF_FIELDS = [
  'operatingSystem',
  'screenSize',
  'displayTechnology',
  'resolution',
  'refreshRate',
  'processor',
  'ram',
  'storage',
  'mainCamera',
  'frontCamera',
  'batteryCapacity',
  'chargingSpeed',
  'waterResistance',
] as const;

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const idsParam = typeof req.query.ids === 'string' ? req.query.ids : '';
    const ids = Array.from(
      new Set(
        idsParam
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).slice(0, 3);

    if (ids.length === 0) {
      res.json({ success: true, data: { smartphones: [], differences: {} } });
      return;
    }

    const marketId = typeof req.query.marketId === 'string' && req.query.marketId ? req.query.marketId : undefined;
    const currency = typeof req.query.currency === 'string' && req.query.currency ? req.query.currency.toUpperCase() : undefined;

    const [phones, rates] = await Promise.all([
      prisma.smartphone.findMany({
        where: {
          OR: [{ id: { in: ids } }, { slug: { in: ids } }],
        },
        include: {
          brand: true,
          specifications: true,
          marketPrices: {
            include: {
              market: {
                include: {
                  city: { include: { state: true, country: true } },
                },
              },
              dataSource: { select: { id: true, name: true, isDemonstration: true } },
            },
            orderBy: { collectedAt: 'desc' },
          },
        },
      }),
      getExchangeRatesMap(),
    ]);

    if (phones.length === 0) {
      throw new AppError('No matching smartphones found for comparison', 404, 'NOT_FOUND');
    }

    const formattedPhones = await Promise.all(
      phones.map(async (phone) => {
        const formattedPrices = await Promise.all(
          phone.marketPrices.map((p) => formatPriceRecord(p, currency, rates))
        );
        const selectedMarketPrice = marketId
          ? formattedPrices.find((p) => p.marketId === marketId) ?? null
          : formattedPrices[0] ?? null;

        return {
          ...phone,
          marketPrices: formattedPrices,
          selectedMarketPrice,
        };
      })
    );

    const differences: Record<string, boolean> = {};
    for (const field of SPEC_DIFF_FIELDS) {
      const values = new Set(
        formattedPhones.map((p) => (p.specifications ? p.specifications[field] ?? 'N/A' : 'N/A'))
      );
      differences[field] = values.size > 1;
    }

    res.json({
      success: true,
      data: {
        smartphones: formattedPhones,
        differences,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
