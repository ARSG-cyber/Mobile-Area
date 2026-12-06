# Mobile Area — Database Architecture

Mobile Area uses **PostgreSQL 18** with **Prisma ORM** (`backend/prisma/schema.prisma`).

## Relational Tables

| Table | Purpose |
| --- | --- |
| `roles` | Authorization roles (`USER`, `ADMIN`) |
| `users` | Registered platform users & administrators (no seller/shop-owner accounts) |
| `user_preferences` | Saved preferred currency, theme, and region (`country`, `state`, `city`, `market`) |
| `brands` | Smartphone manufacturers with origin, history, and popular series |
| `smartphones` | Smartphone models, release metadata, trending/launch flags |
| `smartphone_specifications` | Normalized 1:1 technical specifications grouped by General, Display, Performance, Camera, Battery, Other |
| `product_images` | Multi-angle / color variant product images |
| `countries` | Supported international countries with ISO codes and local currencies |
| `states` | States / provinces within each country |
| `cities` | Cities within each state/province and country |
| `mobile_markets` | Physical regional mobile markets (e.g. Rex City in Faisalabad, Al Fahidi / Deira in Dubai) |
| `mobile_shops` | Publicly listed shop directory entries inside mobile markets (informational only) |
| `data_sources` | Modular data source registry distinguishing demonstration vs. external providers |
| `market_prices` | Current regional market price records with category, source, verification status, and deltas |
| `price_history` | Time-series historical price entries indexed by smartphone, market, and timestamp |
| `exchange_rates` | Currency conversion reference rates (used strictly for clearly labeled converted display) |
| `favorites` | Saved favorite smartphones and favorite markets per user |
| `audit_logs` | Administrative action trail for compliance and traceability |

## Prisma Migrations & Seeding

Run from `backend/`:

```bash
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
```
