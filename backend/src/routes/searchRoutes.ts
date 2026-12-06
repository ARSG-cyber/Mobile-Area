import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const isAutocomplete = req.query.autocomplete === 'true';
    const takeLimit = isAutocomplete ? 5 : 12;

    if (!q || q.length < 1) {
      res.json({
        success: true,
        data: {
          query: '',
          smartphones: [],
          brands: [],
          markets: [],
          cities: [],
          countries: [],
        },
      });
      return;
    }

    const [smartphones, brands, markets, cities, countries] = await Promise.all([
      prisma.smartphone.findMany({
        where: {
          OR: [
            { model: { contains: q, mode: 'insensitive' } },
            { brand: { name: { contains: q, mode: 'insensitive' } } },
            { specifications: { processor: { contains: q, mode: 'insensitive' } } },
            { specifications: { chipset: { contains: q, mode: 'insensitive' } } },
            { specifications: { mainCamera: { contains: q, mode: 'insensitive' } } },
            { specifications: { displayTechnology: { contains: q, mode: 'insensitive' } } },
          ],
        },
        take: takeLimit,
        orderBy: [{ isTrending: 'desc' }, { model: 'asc' }],
        include: {
          brand: { select: { id: true, name: true, slug: true } },
          specifications: {
            select: { processor: true, ram: true, storage: true, screenSize: true },
          },
        },
      }),
      prisma.brand.findMany({
        where: {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { countryOfOrigin: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: takeLimit,
        include: { _count: { select: { smartphones: true } } },
      }),
      prisma.mobileMarket.findMany({
        where: {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { address: { contains: q, mode: 'insensitive' } },
            { city: { name: { contains: q, mode: 'insensitive' } } },
          ],
        },
        take: takeLimit,
        include: {
          city: { include: { country: { select: { name: true, flagEmoji: true, code: true } } } },
        },
      }),
      prisma.city.findMany({
        where: { name: { contains: q, mode: 'insensitive' } },
        take: takeLimit,
        include: {
          state: { select: { name: true } },
          country: { select: { name: true, flagEmoji: true } },
          _count: { select: { markets: true } },
        },
      }),
      prisma.country.findMany({
        where: {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { code: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: takeLimit,
        include: { _count: { select: { cities: true } } },
      }),
    ]);

    res.json({
      success: true,
      data: {
        query: q,
        smartphones,
        brands,
        markets,
        cities,
        countries,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
