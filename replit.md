# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.
Animator client booking system — mobile app (Expo) + Express API + PostgreSQL.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Mobile**: Expo (React Native) with Expo Router
- **Object Storage**: Google Cloud Storage (Replit-managed)
- **Email**: nodemailer (SMTP, configured via env vars)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── mobile/             # Expo React Native mobile app
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts
├── pnpm-workspace.yaml     # pnpm workspace
├── tsconfig.base.json      # Shared TS options
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## Database Schema

### characters
- id (serial, PK)
- name (text, not null)
- description (text, not null)
- photo_urls (jsonb, string array)
- created_at (timestamp, default now)

### bookings
- id (serial, PK)
- date (date, not null)
- time (text, not null) — e.g. "10:00"
- character_id (integer, FK → characters.id)
- client_name (text, not null)
- client_phone (text, not null)
- client_email (text, nullable)
- client_address (text, not null)
- status (text, not null, default 'pending') — values: pending, confirmed, rejected (CHECK constraint enforced)
- created_at (timestamp, default now)
- UNIQUE(date, time) — prevents double booking

### availability_rules
- id (serial, PK)
- day_of_week (integer, 1=Mon .. 7=Sun)
- time (text, not null) — e.g. "10:00"
- is_available (boolean, default true)

## API Endpoints

- `GET /api/characters` — list all characters
- `GET /api/characters/:id` — get character by ID
- `POST /api/characters` — create character (admin)
- `PUT /api/characters/:id` — update character (admin)
- `DELETE /api/characters/:id` — delete character (admin, blocked if has bookings)
- `GET /api/available-slots?date=YYYY-MM-DD[&characterId=N]` — get time slots for a date (uses availability_rules table)
- `POST /api/bookings` — create a booking (validates conflicts)
- `GET /api/bookings?date=YYYY-MM-DD&status=pending|confirmed|rejected` — list bookings with optional filters
- `PATCH /api/bookings/:id/confirm` — confirm a booking (sends email if SMTP configured)
- `PATCH /api/bookings/:id/reject` — reject a booking (sends email if SMTP configured)
- `GET /api/booked-dates?year=N&month=N` — booked dates in a month
- `POST /api/storage/uploads/request-url` — presigned upload URL
- `GET /api/storage/objects/*` — serve uploaded objects
- `GET /api/storage/public-objects/*` — serve public assets

## Email Configuration (SMTP)

Email notifications are sent via nodemailer when bookings are confirmed/rejected.
Configure these environment variables to enable:
- `SMTP_HOST` — SMTP server hostname (e.g. smtp.gmail.com)
- `SMTP_PORT` — SMTP port (587 for TLS, 465 for SSL)
- `SMTP_USER` — SMTP username / email
- `SMTP_PASS` — SMTP password / app password
- `SMTP_FROM` — From address (defaults to SMTP_USER)

If not configured, email sending is gracefully skipped.

## Available Time Slots

Hardcoded: 09:00, 10:00, 11:00, 12:00, 13:00, 14:00, 15:00, 16:00, 17:00, 18:00

## Mobile App Screens

- **Home (index)** — character picker, calendar, time slots, booking button
  - Long press on "Registracija" title (800ms) → navigates to admin screen
- **Booking** — contact form (name, phone, address, email), booking summary
- **Confirmation** — success screen with booking details including address
- **Character Detail** — character info and photo gallery (modal)
- **Admin** — booking management: list all bookings, filter by status and date (today/tomorrow/week), confirm/reject with color-coded badges

## Scripts

- `pnpm --filter @workspace/scripts run seed` — seed sample characters
- `pnpm --filter @workspace/db run push` — push DB schema
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client code

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references
