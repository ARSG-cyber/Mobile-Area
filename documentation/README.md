# Mobile Area — Documentation & Local Setup Guide

**Tagline:** *Explore Phones. Compare Prices. Discover Markets.*

Mobile Area is an international mobile phone information and regional market intelligence platform built with React, TypeScript, Tailwind CSS, Recharts, Node.js, Express, Socket.IO, Prisma ORM, and PostgreSQL.

## Directory Structure

```text
Mobile Area/
├── frontend/        # React + TypeScript + Vite + Tailwind + Recharts + Socket.IO client
├── backend/         # Express + TypeScript + Prisma + Socket.IO + Zod API
├── database/        # Database schema documentation & migration notes
└── documentation/   # Setup guide, API reference, and verification checklist
```

## Prerequisites

- **Node.js** v20+ (verified on v24.12.0)
- **PostgreSQL** 16+ running on `localhost:5432` (verified on PostgreSQL 18.6)

## Local Setup

### 1. Backend Configuration

1. Copy `backend/.env.example` to `backend/.env` and set your PostgreSQL `DATABASE_URL` and a strong `JWT_SECRET`.
2. Install dependencies, run Prisma migrations, and seed the demonstration dataset:

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

The API and Socket.IO server run on `http://localhost:5000`.

### 2. Frontend Configuration

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173`.

## Key Endpoints

- `GET /api/health` — PostgreSQL connectivity & service health
- `GET /api/brands` & `GET /api/brands/:idOrSlug`
- `GET /api/smartphones` & `GET /api/smartphones/:idOrSlug`
- `GET /api/countries`, `GET /api/states`, `GET /api/cities`, `GET /api/markets`, `GET /api/markets/:idOrSlug`
- `GET /api/prices`, `GET /api/prices/drops`, `GET /api/prices/trends`, `GET /api/prices/currencies`
- `GET /api/compare?ids=...`
- `GET /api/search?q=...`
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/user/preferences`, `PUT /api/user/preferences`, `GET /api/user/favorites`, `POST /api/user/favorites`
- `GET /api/admin/overview`, `POST /api/admin/prices` (saves PostgreSQL + PriceHistory + emits Socket.IO `price:updated`)

## Demonstration Accounts (Seeded in PostgreSQL)

- **Standard User:** `demo@mobilearea.io` / `UserDemo123!`
- **Platform Admin:** `admin@mobilearea.io` / `AdminArea123!`

> **Note:** Seeded market prices are clearly labeled `DEMONSTRATION` (`Mobile Area Demonstration Dataset`) until real external providers are configured via environment variables.
