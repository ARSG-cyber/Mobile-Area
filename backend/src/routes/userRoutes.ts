import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AppError } from '../utils/errors';

const router = Router();
router.use(authenticate);

const preferencesSchema = z.object({
  preferredCurrency: z.enum(['PKR', 'USD', 'GBP', 'AED', 'SAR', 'EUR', 'INR']).optional(),
  preferredCountryId: z.string().nullable().optional(),
  preferredStateId: z.string().nullable().optional(),
  preferredCityId: z.string().nullable().optional(),
  preferredMarketId: z.string().nullable().optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
});

const favoriteSchema = z
  .object({
    smartphoneId: z.string().optional(),
    marketId: z.string().optional(),
  })
  .refine((d) => Boolean(d.smartphoneId) !== Boolean(d.marketId), {
    message: 'Provide either smartphoneId or marketId',
  });

router.get('/preferences', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prefs = await prisma.userPreference.findUnique({
      where: { userId: req.user!.id },
      include: {
        preferredCountry: true,
        preferredState: true,
        preferredCity: true,
        preferredMarket: true,
      },
    });
    res.json({ success: true, data: prefs });
  } catch (err) {
    next(err);
  }
});

router.put('/preferences', validate({ body: preferencesSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = req.body as z.infer<typeof preferencesSchema>;
    const prefs = await prisma.userPreference.upsert({
      where: { userId: req.user!.id },
      update: data,
      create: {
        userId: req.user!.id,
        preferredCurrency: data.preferredCurrency ?? 'USD',
        preferredCountryId: data.preferredCountryId ?? null,
        preferredStateId: data.preferredStateId ?? null,
        preferredCityId: data.preferredCityId ?? null,
        preferredMarketId: data.preferredMarketId ?? null,
        theme: data.theme ?? 'light',
      },
      include: {
        preferredCountry: true,
        preferredState: true,
        preferredCity: true,
        preferredMarket: true,
      },
    });
    res.json({ success: true, data: prefs });
  } catch (err) {
    next(err);
  }
});

router.get('/favorites', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: {
        smartphone: {
          include: {
            brand: { select: { id: true, name: true, slug: true } },
            specifications: { select: { screenSize: true, processor: true, ram: true, storage: true } },
          },
        },
        market: {
          include: {
            city: { include: { state: true, country: true } },
          },
        },
      },
    });
    res.json({ success: true, data: favorites });
  } catch (err) {
    next(err);
  }
});

router.post('/favorites', validate({ body: favoriteSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { smartphoneId, marketId } = req.body as z.infer<typeof favoriteSchema>;

    if (smartphoneId) {
      const existing = await prisma.favorite.findUnique({
        where: { userId_smartphoneId: { userId: req.user!.id, smartphoneId } },
      });
      if (existing) {
        await prisma.favorite.delete({ where: { id: existing.id } });
        res.json({ success: true, data: { action: 'removed', id: existing.id } });
        return;
      }
      const created = await prisma.favorite.create({
        data: { userId: req.user!.id, smartphoneId },
      });
      res.status(201).json({ success: true, data: { action: 'added', favorite: created } });
      return;
    }

    if (marketId) {
      const existing = await prisma.favorite.findUnique({
        where: { userId_marketId: { userId: req.user!.id, marketId } },
      });
      if (existing) {
        await prisma.favorite.delete({ where: { id: existing.id } });
        res.json({ success: true, data: { action: 'removed', id: existing.id } });
        return;
      }
      const created = await prisma.favorite.create({
        data: { userId: req.user!.id, marketId },
      });
      res.status(201).json({ success: true, data: { action: 'added', favorite: created } });
      return;
    }

    throw new AppError('Invalid favorite payload', 400, 'BAD_REQUEST');
  } catch (err) {
    next(err);
  }
});

router.delete('/favorites/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.favorite.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.userId !== req.user!.id) {
      throw new AppError('Favorite not found', 404, 'NOT_FOUND');
    }
    await prisma.favorite.delete({ where: { id: existing.id } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

export default router;
