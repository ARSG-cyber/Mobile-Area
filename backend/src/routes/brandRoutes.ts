import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../utils/errors';
import { formatPriceRecord } from '../services/priceService';
import { getExchangeRatesMap } from '../services/currencyService';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const popularOnly = req.query.popular === 'true';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const brands = await prisma.brand.findMany({
      where: {
        ...(popularOnly ? { isPopular: true } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { countryOfOrigin: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        _count: { select: { smartphones: true } },
      },
      orderBy: [{ isPopular: 'desc' }, { name: 'asc' }],
    });

    res.json({
      success: true,
      data: brands,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:idOrSlug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { idOrSlug } = req.params;
    const marketId = typeof req.query.marketId === 'string' ? req.query.marketId : undefined;
    const currency = typeof req.query.currency === 'string' ? req.query.currency.toUpperCase() : undefined;

    const brand = await prisma.brand.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        smartphones: {
          orderBy: [{ releaseDate: 'desc' }, { model: 'asc' }],
          include: {
            specifications: {
              select: {
                screenSize: true,
                processor: true,
                ram: true,
                storage: true,
                mainCamera: true,
                batteryCapacity: true,
              },
            },
            marketPrices: {
              where: marketId ? { marketId } : undefined,
              orderBy: { priceAmount: 'asc' },
              take: 1,
              include: {
                market: {
                  include: {
                    city: { include: { country: true } },
                  },
                },
                dataSource: { select: { id: true, name: true, isDemonstration: true } },
              },
            },
          },
        },
      },
    });

    if (!brand) {
      throw new AppError('Brand not found', 404, 'NOT_FOUND');
    }

    const rates = await getExchangeRatesMap();
    const smartphonesWithPrices = await Promise.all(
      brand.smartphones.map(async (phone) => {
        const topPrice = phone.marketPrices[0]
          ? await formatPriceRecord(phone.marketPrices[0], currency, rates)
          : null;
        return {
          ...phone,
          startingPrice: topPrice,
        };
      })
    );

    res.json({
      success: true,
      data: {
        ...brand,
        smartphones: smartphonesWithPrices,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
