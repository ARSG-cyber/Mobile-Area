# MOBILE AREA

**Explore Phones. Compare Prices. Discover Markets.**

Mobile Area is a full-stack international mobile phone information and regional market intelligence platform. It enables users to explore verified smartphone specifications, track historical price movements across international mobile markets, compare devices side by side, and view real-time market price updates.

> Mobile Area is an informational intelligence platform—not an online store or seller marketplace. Seeded regional prices are labeled **Demonstration Data** until external providers are configured.

---

## Key Features

- **Smartphone Database & Specifications** — Indexed catalog across 18 international manufacturers (`Apple`, `Samsung`, `Xiaomi`, `Redmi`, `POCO`, `Vivo`, `OPPO`, `Realme`, `OnePlus`, `Google Pixel`, `Motorola`, `Infinix`, `Tecno`, `Huawei`, `Honor`, `Sony`, `Nokia`, `Nothing`) organized by Display, Performance, Camera, Battery, Connectivity, and Design.
- **Hierarchical Market Explorer** — Navigate `Country → State/Province → City → Mobile Market` (e.g., `Pakistan → Punjab → Faisalabad → Rex City` or `UAE → Dubai → Al Fahidi Mobile Market`) with localized pricing and publicly sourced shop directory listings.
- **Price Tracking & Analytics** — Interactive Recharts price history across `7D`, `30D`, `3M`, `6M`, and `1Y` timeframes, plus biggest drops, price increases, and stable market trackers.
- **Side-by-Side Comparison** — Compare up to 3 smartphones across hardware specs and regional market prices with difference highlighting.
- **Multi-Currency Display** — Supports `PKR`, `USD`, `GBP`, `AED`, `SAR`, `EUR`, and `INR`, clearly distinguishing converted estimates from native regional market prices.
- **Real-Time Market Updates** — Socket.IO broadcasts live `price:updated` events when database price records change.
- **User Preferences & Admin Console** — JWT-authenticated user accounts for saved regions and favorites, plus an RBAC-protected internal administrator dashboard for catalog, market, price, and data-source management.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router, Axios, Recharts, Socket.IO Client, Lucide Icons |
| **Backend** | Node.js, Express, TypeScript, Socket.IO, Zod, Helmet, CORS, Express Rate Limit, bcryptjs, JWT |
| **Database** | PostgreSQL 18, Prisma ORM |

---

## Project Structure

```text
Mobile Area/
├── frontend/        # React + TypeScript web application
├── backend/         # Express REST API, Prisma schema/seed, Socket.IO server
├── database/        # Relational database overview & schema notes
├── documentation/   # Detailed setup and API documentation
└── README.md
```

---

## Quick Start

### Prerequisites

- **Node.js** v20+
- **PostgreSQL** 16+ running locally on port `5432`

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env   # Configure DATABASE_URL and JWT_SECRET
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

The API and Socket.IO server start on `http://localhost:5000` (health check: `GET /api/health`).

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The web application starts on `http://localhost:5173`.

---

## Seeded Demonstration Accounts

- **Standard User:** `demo@mobilearea.io` / `UserDemo123!`
- **Administrator:** `admin@mobilearea.io` / `AdminArea123!`

---

## Scripts

- **Backend (`backend/`)**: `npm run dev`, `npm run build`, `npm run start`, `npm run lint`, `npm run prisma:migrate`, `npm run prisma:seed`
- **Frontend (`frontend/`)**: `npm run dev`, `npm run build`, `npm run lint`, `npm run preview`

For detailed API endpoints and schema notes, see [documentation/README.md](documentation/README.md) and [database/README.md](database/README.md).
