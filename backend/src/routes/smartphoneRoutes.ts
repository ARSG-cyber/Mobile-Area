import { Router, Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import { AppError } from '../utils/errors';
import { formatPriceRecord } from '../services/priceService';
import { getExchangeRatesMap } from '../services/currencyService';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 16));
    const skip = (page - 1) * limit;

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const brandSlug = typeof req.query.brand === 'string' ? req.query.brand.trim() : '';
    const brandId = typeof req.query.brandId === 'string' ? req.query.brandId.trim() : '';
    const trending = req.query.trending === 'true';
    const latest = req.query.latest === 'true';
    const availability = typeof req.query.availability === 'string' ? req.query.availability.trim() : '';
    const marketId = typeof req.query.marketId === 'string' ? req.query.marketId.trim() : '';
    const currency = typeof req.query.currency === 'string' ? req.query.currency.trim().toUpperCase() : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';

    const where: Prisma.SmartphoneWhereInput = {
      ...(trending ? { isTrending: true } : {}),
      ...(latest ? { isLatestLaunch: true } : {}),
      ...(availability ? { availability } : {}),
      ...(brandId ? { brandId } : {}),
      ...(brandSlug ? { brand: { slug: brandSlug } } : {}),
      ...(search
        ? {
            OR: [
              { model: { contains: search, mode: 'insensitive' } },
              { brand: { name: { contains: search, mode: 'insensitive' } } },
              { specifications: { processor: { contains: search, mode: 'insensitive' } } },
              { specifications: { chipset: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    let orderBy: Prisma.SmartphoneOrderByWithRelationInput[] = [{ releaseDate: 'desc' }, { model: 'asc' }];
    if (sort === 'name') {
      orderBy = [{ model: 'asc' }];
    } else if (sort === 'trending') {
      orderBy = [{ isTrending: 'desc' }, { releaseDate: 'desc' }];
    }

    const [total, items, rates] = await Promise.all([
      prisma.smartphone.count({ where }),
      prisma.smartphone.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
          specifications: {
            select: {
              screenSize: true,
              displayTechnology: true,
              processor: true,
              ram: true,
              storage: true,
              mainCamera: true,
              batteryCapacity: true,
              operatingSystem: true,
            },
          },
          marketPrices: {
            where: marketId ? { marketId } : undefined,
            orderBy: { priceAmount: 'asc' },
            take: 1,
            include: {
              market: {
                include: {
                  city: {
                    include: { country: true },
                  },
                },
              },
              dataSource: { select: { id: true, name: true, isDemonstration: true } },
            },
          },
        },
      }),
      getExchangeRatesMap(),
    ]);

    const formatted = await Promise.all(
      items.map(async (phone) => {
        const leadPrice = phone.marketPrices[0]
          ? await formatPriceRecord(phone.marketPrices[0], currency, rates)
          : null;
        return {
          ...phone,
          startingPrice: leadPrice,
        };
      })
    );

    if (sort === 'price_asc') {
      formatted.sort(
        (a, b) => (a.startingPrice?.displayPriceAmount ?? Number.MAX_SAFE_INTEGER) - (b.startingPrice?.displayPriceAmount ?? Number.MAX_SAFE_INTEGER)
      );
    } else if (sort === 'price_desc') {
      formatted.sort((a, b) => (b.startingPrice?.displayPriceAmount ?? 0) - (a.startingPrice?.displayPriceAmount ?? 0));
    }

    res.json({
      success: true,
      data: formatted,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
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

    const smartphone = await prisma.smartphone.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        brand: true,
        specifications: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        marketPrices: {
          orderBy: { collectedAt: 'desc' },
          include: {
            market: {
              include: {
                city: {
                  include: {
                    state: true,
                    country: true,
                  },
                },
              },
            },
            dataSource: true,
          },
        },
      },
    });

    if (!smartphone) {
      throw new AppError('Smartphone not found', 404, 'NOT_FOUND');
    }

    const rates = await getExchangeRatesMap();
    const formattedPrices = await Promise.all(
      smartphone.marketPrices.map((p) => formatPriceRecord(p, currency, rates))
    );

    const selectedMarketPrices = marketId
      ? formattedPrices.filter((p) => p.marketId === marketId)
      : [];

    res.json({
      success: true,
      data: {
        ...smartphone,
        marketPrices: formattedPrices,
        selectedMarketPrices,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
