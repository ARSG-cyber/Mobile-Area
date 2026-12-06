import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../utils/errors';
import { formatPriceRecord } from '../services/priceService';
import { getExchangeRatesMap } from '../services/currencyService';

const router = Router();

router.get('/countries', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const countries = await prisma.country.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { code: { contains: search, mode: 'insensitive' } },
              { region: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: {
        _count: {
          select: { states: true, cities: true },
        },
        states: {
          orderBy: { name: 'asc' },
          include: {
            cities: {
              orderBy: { name: 'asc' },
              include: {
                markets: {
                  orderBy: { name: 'asc' },
                  select: { id: true, name: true, slug: true, isPopular: true },
                },
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    res.json({ success: true, data: countries });
  } catch (err) {
    next(err);
  }
});

router.get('/states', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const countryId = typeof req.query.countryId === 'string' ? req.query.countryId : undefined;
    const states = await prisma.state.findMany({
      where: countryId ? { countryId } : undefined,
      orderBy: { name: 'asc' },
      include: { _count: { select: { cities: true } } },
    });
    res.json({ success: true, data: states });
  } catch (err) {
    next(err);
  }
});

router.get('/cities', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const countryId = typeof req.query.countryId === 'string' ? req.query.countryId : undefined;
    const stateId = typeof req.query.stateId === 'string' ? req.query.stateId : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const cities = await prisma.city.findMany({
      where: {
        ...(countryId ? { countryId } : {}),
        ...(stateId ? { stateId } : {}),
        ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      },
      include: {
        state: { select: { id: true, name: true } },
        country: { select: { id: true, name: true, code: true, currencyCode: true, flagEmoji: true } },
        _count: { select: { markets: true } },
      },
      orderBy: [{ isPopular: 'desc' }, { name: 'asc' }],
    });

    res.json({ success: true, data: cities });
  } catch (err) {
    next(err);
  }
});

router.get('/markets', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const countryId = typeof req.query.countryId === 'string' ? req.query.countryId : undefined;
    const stateId = typeof req.query.stateId === 'string' ? req.query.stateId : undefined;
    const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
    const popular = req.query.popular === 'true';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const markets = await prisma.mobileMarket.findMany({
      where: {
        ...(popular ? { isPopular: true } : {}),
        ...(cityId ? { cityId } : {}),
        ...(stateId ? { city: { stateId } } : {}),
        ...(countryId ? { city: { countryId } } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { address: { contains: search, mode: 'insensitive' } },
                { city: { name: { contains: search, mode: 'insensitive' } } },
                { city: { country: { name: { contains: search, mode: 'insensitive' } } } },
              ],
            }
          : {}),
      },
      include: {
        city: {
          include: {
            state: { select: { id: true, name: true } },
            country: { select: { id: true, name: true, code: true, currencyCode: true, flagEmoji: true } },
          },
        },
        _count: {
          select: { shops: true, marketPrices: true },
        },
      },
      orderBy: [{ isPopular: 'desc' }, { name: 'asc' }],
    });

    res.json({ success: true, data: markets });
  } catch (err) {
    next(err);
  }
});

router.get('/markets/:idOrSlug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { idOrSlug } = req.params;
    const currency = typeof req.query.currency === 'string' ? req.query.currency.toUpperCase() : undefined;

    const market = await prisma.mobileMarket.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        city: {
          include: {
            state: true,
            country: true,
          },
        },
        shops: {
          orderBy: { name: 'asc' },
        },
        marketPrices: {
          orderBy: { collectedAt: 'desc' },
          include: {
            smartphone: {
              include: {
                brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
                specifications: {
                  select: {
                    screenSize: true,
                    processor: true,
                    ram: true,
                    storage: true,
                    batteryCapacity: true,
                  },
                },
              },
            },
            dataSource: { select: { id: true, name: true, isDemonstration: true } },
          },
        },
      },
    });

    if (!market) {
      throw new AppError('Mobile market not found', 404, 'NOT_FOUND');
    }

    const rates = await getExchangeRatesMap();
    const formattedPrices = await Promise.all(
      market.marketPrices.map((p) => formatPriceRecord(p, currency, rates))
    );

    res.json({
      success: true,
      data: {
        ...market,
        marketPrices: formattedPrices,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
