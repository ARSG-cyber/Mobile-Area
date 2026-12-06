import { Router, Request, Response, NextFunction } from 'express';
import { PriceCategory, ProviderType, VerificationStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/database';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { upsertMarketPrice } from '../services/priceService';
import { createAuditLog } from '../services/auditService';
import { getRegisteredProviders, runProviderSync } from '../providers/marketDataProvider';
import { syncExchangeRatesFromProvider } from '../providers/exchangeRateProvider';

const router = Router();
router.use(authenticate, requireAdmin);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const brandSchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug: z.string().trim().optional(),
  logoUrl: z.string().trim().nullable().optional(),
  countryOfOrigin: z.string().trim().min(2).max(80),
  foundedYear: z.coerce.number().int().min(1850).max(2030).nullable().optional(),
  description: z.string().trim().min(5),
  history: z.string().trim().min(5),
  popularSeries: z.array(z.string().trim()).default([]),
  websiteUrl: z.string().trim().nullable().optional(),
  isPopular: z.boolean().default(false),
});

const specFieldsSchema = z.object({
  operatingSystem: z.string().nullable().optional(),
  networkTechnology: z.string().nullable().optional(),
  simInfo: z.string().nullable().optional(),
  screenSize: z.string().nullable().optional(),
  displayTechnology: z.string().nullable().optional(),
  resolution: z.string().nullable().optional(),
  refreshRate: z.string().nullable().optional(),
  screenProtection: z.string().nullable().optional(),
  processor: z.string().nullable().optional(),
  chipset: z.string().nullable().optional(),
  cpu: z.string().nullable().optional(),
  gpu: z.string().nullable().optional(),
  ram: z.string().nullable().optional(),
  storage: z.string().nullable().optional(),
  expandableStorage: z.string().nullable().optional(),
  mainCamera: z.string().nullable().optional(),
  ultraWideCamera: z.string().nullable().optional(),
  telephotoCamera: z.string().nullable().optional(),
  frontCamera: z.string().nullable().optional(),
  videoRecording: z.string().nullable().optional(),
  batteryCapacity: z.string().nullable().optional(),
  chargingSpeed: z.string().nullable().optional(),
  wirelessCharging: z.string().nullable().optional(),
  fingerprint: z.string().nullable().optional(),
  faceUnlock: z.string().nullable().optional(),
  waterResistance: z.string().nullable().optional(),
  connectivity: z.string().nullable().optional(),
  dimensions: z.string().nullable().optional(),
  weight: z.string().nullable().optional(),
  colours: z.string().nullable().optional(),
});

const smartphoneSchema = z.object({
  brandId: z.string().min(1),
  model: z.string().trim().min(1).max(120),
  slug: z.string().trim().optional(),
  releaseDate: z.string().nullable().optional(),
  releaseYear: z.coerce.number().int().min(2005).max(2030).nullable().optional(),
  availability: z.enum(['Available', 'Upcoming', 'Discontinued']).default('Available'),
  isTrending: z.boolean().default(false),
  isLatestLaunch: z.boolean().default(false),
  primaryImageUrl: z.string().trim().nullable().optional(),
  summary: z.string().trim().nullable().optional(),
  specifications: specFieldsSchema.optional(),
});

const marketPriceSchema = z.object({
  smartphoneId: z.string().min(1),
  marketId: z.string().min(1),
  dataSourceId: z.string().min(1),
  currency: z.enum(['PKR', 'USD', 'GBP', 'AED', 'SAR', 'EUR', 'INR']),
  variantLabel: z.string().trim().min(1).max(80).default('Standard'),
  priceAmount: z.coerce.number().positive(),
  priceCategory: z.nativeEnum(PriceCategory),
  verificationStatus: z.nativeEnum(VerificationStatus),
});

const countrySchema = z.object({
  name: z.string().trim().min(2),
  code: z.string().trim().length(2).toUpperCase(),
  currencyCode: z.enum(['PKR', 'USD', 'GBP', 'AED', 'SAR', 'EUR', 'INR']),
  flagEmoji: z.string().trim().optional(),
  region: z.string().trim().optional(),
});

const stateSchema = z.object({
  countryId: z.string().min(1),
  name: z.string().trim().min(2),
  code: z.string().trim().optional(),
});

const citySchema = z.object({
  countryId: z.string().min(1),
  stateId: z.string().min(1),
  name: z.string().trim().min(2),
  isPopular: z.boolean().default(false),
});

const marketSchema = z.object({
  cityId: z.string().min(1),
  name: z.string().trim().min(2),
  slug: z.string().trim().optional(),
  address: z.string().trim().nullable().optional(),
  description: z.string().trim().nullable().optional(),
  latitude: z.coerce.number().nullable().optional(),
  longitude: z.coerce.number().nullable().optional(),
  establishedInfo: z.string().trim().nullable().optional(),
  isPopular: z.boolean().default(false),
});

const shopSchema = z.object({
  marketId: z.string().min(1),
  name: z.string().trim().min(2),
  floorOrUnit: z.string().trim().nullable().optional(),
  publicAddress: z.string().trim().nullable().optional(),
  category: z.string().trim().default('Multi-Brand Retail'),
  dataSourceName: z.string().trim().default('Public Directory Reference'),
  isVerifiedPublicListing: z.boolean().default(false),
});

const dataSourceSchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().optional(),
  providerType: z.nativeEnum(ProviderType),
  description: z.string().trim().nullable().optional(),
  baseUrl: z.string().trim().nullable().optional(),
  isActive: z.boolean().default(true),
  isDemonstration: z.boolean().default(true),
});

router.get('/overview', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [
      brandsCount,
      smartphonesCount,
      marketsCount,
      pricesCount,
      shopsCount,
      usersCount,
      dataSources,
      recentHistory,
      auditLogs,
    ] = await Promise.all([
      prisma.brand.count(),
      prisma.smartphone.count(),
      prisma.mobileMarket.count(),
      prisma.marketPrice.count(),
      prisma.mobileShop.count(),
      prisma.user.count(),
      prisma.dataSource.findMany({ orderBy: { createdAt: 'asc' } }),
      prisma.priceHistory.findMany({
        take: 20,
        orderBy: { recordedAt: 'desc' },
        include: {
          smartphone: { include: { brand: { select: { name: true } } } },
          market: { include: { city: { include: { country: true } } } },
          dataSource: { select: { name: true, isDemonstration: true } },
        },
      }),
      prisma.auditLog.findMany({
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { email: true, fullName: true } } },
      }),
    ]);

    res.json({
      success: true,
      data: {
        counts: {
          brands: brandsCount,
          smartphones: smartphonesCount,
          markets: marketsCount,
          prices: pricesCount,
          shops: shopsCount,
          users: usersCount,
        },
        dataSources,
        providers: getRegisteredProviders(),
        recentHistory,
        auditLogs,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/brands', validate({ body: brandSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as z.infer<typeof brandSchema>;
    const brand = await prisma.brand.create({
      data: {
        name: body.name,
        slug: body.slug ? slugify(body.slug) : slugify(body.name),
        logoUrl: body.logoUrl || null,
        countryOfOrigin: body.countryOfOrigin,
        foundedYear: body.foundedYear ?? null,
        description: body.description,
        history: body.history,
        popularSeries: body.popularSeries,
        websiteUrl: body.websiteUrl || null,
        isPopular: body.isPopular,
      },
    });

    await createAuditLog({
      userId: req.user!.id,
      action: 'CREATE_BRAND',
      entityType: 'Brand',
      entityId: brand.id,
      details: { name: brand.name },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: brand });
  } catch (err) {
    next(err);
  }
});

router.put('/brands/:id', validate({ body: brandSchema.partial() }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const brand = await prisma.brand.update({
      where: { id: req.params.id },
      data: req.body,
    });

    await createAuditLog({
      userId: req.user!.id,
      action: 'UPDATE_BRAND',
      entityType: 'Brand',
      entityId: brand.id,
      ipAddress: req.ip,
    });

    res.json({ success: true, data: brand });
  } catch (err) {
    next(err);
  }
});

router.delete('/brands/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.brand.delete({ where: { id: req.params.id } });
    await createAuditLog({
      userId: req.user!.id,
      action: 'DELETE_BRAND',
      entityType: 'Brand',
      entityId: req.params.id,
      ipAddress: req.ip,
    });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

router.post('/smartphones', validate({ body: smartphoneSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as z.infer<typeof smartphoneSchema>;
    const brand = await prisma.brand.findUnique({ where: { id: body.brandId } });
    const generatedSlug = body.slug
      ? slugify(body.slug)
      : slugify(`${brand?.name ?? ''}-${body.model}`);

    const phone = await prisma.smartphone.create({
      data: {
        brandId: body.brandId,
        model: body.model,
        slug: generatedSlug,
        releaseDate: body.releaseDate ? new Date(body.releaseDate) : null,
        releaseYear: body.releaseYear ?? null,
        availability: body.availability,
        isTrending: body.isTrending,
        isLatestLaunch: body.isLatestLaunch,
        primaryImageUrl: body.primaryImageUrl || null,
        summary: body.summary || null,
        specifications: body.specifications
          ? { create: body.specifications }
          : { create: {} },
        images: body.primaryImageUrl
          ? {
              create: {
                imageUrl: body.primaryImageUrl,
                altText: `${brand?.name ?? ''} ${body.model}`.trim(),
                isPrimary: true,
                sortOrder: 0,
              },
            }
          : undefined,
      },
      include: { brand: true, specifications: true, images: true },
    });

    await createAuditLog({
      userId: req.user!.id,
      action: 'CREATE_SMARTPHONE',
      entityType: 'Smartphone',
      entityId: phone.id,
      details: { model: phone.model },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: phone });
  } catch (err) {
    next(err);
  }
});

router.put('/smartphones/:id', validate({ body: smartphoneSchema.partial() }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as z.infer<typeof smartphoneSchema>;
    const { specifications, releaseDate, ...phoneFields } = body;

    const phone = await prisma.smartphone.update({
      where: { id: req.params.id },
      data: {
        ...phoneFields,
        ...(releaseDate !== undefined ? { releaseDate: releaseDate ? new Date(releaseDate) : null } : {}),
        ...(specifications
          ? {
              specifications: {
                upsert: {
                  create: specifications,
                  update: specifications,
                },
              },
            }
          : {}),
      },
      include: { brand: true, specifications: true, images: true },
    });

    await createAuditLog({
      userId: req.user!.id,
      action: 'UPDATE_SMARTPHONE',
      entityType: 'Smartphone',
      entityId: phone.id,
      ipAddress: req.ip,
    });

    res.json({ success: true, data: phone });
  } catch (err) {
    next(err);
  }
});

router.delete('/smartphones/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.smartphone.delete({ where: { id: req.params.id } });
    await createAuditLog({
      userId: req.user!.id,
      action: 'DELETE_SMARTPHONE',
      entityType: 'Smartphone',
      entityId: req.params.id,
      ipAddress: req.ip,
    });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

router.post('/smartphones/:id/images', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const imageSchema = z.object({
      imageUrl: z.string().trim().min(1),
      altText: z.string().trim().optional(),
      colorName: z.string().trim().optional(),
      isPrimary: z.boolean().default(false),
    });
    const body = imageSchema.parse(req.body);

    const created = await prisma.productImage.create({
      data: {
        smartphoneId: req.params.id,
        imageUrl: body.imageUrl,
        altText: body.altText,
        colorName: body.colorName,
        isPrimary: body.isPrimary,
      },
    });
    if (body.isPrimary) {
      await prisma.smartphone.update({
        where: { id: req.params.id },
        data: { primaryImageUrl: body.imageUrl },
      });
    }
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

router.post('/countries', validate({ body: countrySchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const country = await prisma.country.create({ data: req.body });
    await createAuditLog({
      userId: req.user!.id,
      action: 'CREATE_COUNTRY',
      entityType: 'Country',
      entityId: country.id,
      ipAddress: req.ip,
    });
    res.status(201).json({ success: true, data: country });
  } catch (err) {
    next(err);
  }
});

router.post('/states', validate({ body: stateSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const state = await prisma.state.create({ data: req.body });
    res.status(201).json({ success: true, data: state });
  } catch (err) {
    next(err);
  }
});

router.post('/cities', validate({ body: citySchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const city = await prisma.city.create({ data: req.body });
    res.status(201).json({ success: true, data: city });
  } catch (err) {
    next(err);
  }
});

router.post('/markets', validate({ body: marketSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as z.infer<typeof marketSchema>;
    const city = await prisma.city.findUnique({ where: { id: body.cityId } });
    const market = await prisma.mobileMarket.create({
      data: {
        cityId: body.cityId,
        name: body.name,
        slug: body.slug ? slugify(body.slug) : slugify(`${body.name}-${city?.name ?? ''}`),
        address: body.address ?? null,
        description: body.description ?? null,
        latitude: body.latitude ?? null,
        longitude: body.longitude ?? null,
        establishedInfo: body.establishedInfo ?? null,
        isPopular: body.isPopular,
      },
      include: { city: { include: { state: true, country: true } } },
    });

    await createAuditLog({
      userId: req.user!.id,
      action: 'CREATE_MARKET',
      entityType: 'MobileMarket',
      entityId: market.id,
      ipAddress: req.ip,
    });
    res.status(201).json({ success: true, data: market });
  } catch (err) {
    next(err);
  }
});

router.post('/shops', validate({ body: shopSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shop = await prisma.mobileShop.create({ data: req.body });
    await createAuditLog({
      userId: req.user!.id,
      action: 'CREATE_SHOP',
      entityType: 'MobileShop',
      entityId: shop.id,
      ipAddress: req.ip,
    });
    res.status(201).json({ success: true, data: shop });
  } catch (err) {
    next(err);
  }
});

router.delete('/shops/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.mobileShop.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

router.post('/prices', validate({ body: marketPriceSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as z.infer<typeof marketPriceSchema>;
    const saved = await upsertMarketPrice(body);

    await createAuditLog({
      userId: req.user!.id,
      action: 'UPSERT_MARKET_PRICE',
      entityType: 'MarketPrice',
      entityId: saved.id,
      details: {
        smartphoneId: body.smartphoneId,
        marketId: body.marketId,
        priceAmount: body.priceAmount,
        currency: body.currency,
      },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    next(err);
  }
});

router.get('/price-history', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const history = await prisma.priceHistory.findMany({
      take: 50,
      orderBy: { recordedAt: 'desc' },
      include: {
        smartphone: { include: { brand: { select: { name: true } } } },
        market: { include: { city: { include: { country: true } } } },
        dataSource: { select: { name: true, isDemonstration: true } },
      },
    });
    res.json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
});

router.get('/data-sources', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const sources = await prisma.dataSource.findMany({ orderBy: { createdAt: 'asc' } });
    res.json({ success: true, data: sources });
  } catch (err) {
    next(err);
  }
});

router.post('/data-sources', validate({ body: dataSourceSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as z.infer<typeof dataSourceSchema>;
    const source = await prisma.dataSource.create({
      data: {
        ...body,
        slug: body.slug ? slugify(body.slug) : slugify(body.name),
      },
    });
    res.status(201).json({ success: true, data: source });
  } catch (err) {
    next(err);
  }
});

router.patch('/data-sources/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const patchSchema = z.object({ isActive: z.boolean().optional(), description: z.string().optional() });
    const data = patchSchema.parse(req.body);
    const updated = await prisma.dataSource.update({ where: { id: req.params.id }, data });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/providers/:slug/sync', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await runProviderSync(req.params.slug);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.post('/exchange-rates/sync', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const status = await syncExchangeRatesFromProvider();
    res.json({ success: true, data: status });
  } catch (err) {
    next(err);
  }
});

export default router;
