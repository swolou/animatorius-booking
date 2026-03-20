# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.
Animator client booking system — React+Vite website + Express API + PostgreSQL.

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
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui
- **Object Storage**: Google Cloud Storage (Replit-managed)
- **Email**: nodemailer (SMTP, configured via env vars)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── website/            # React + Vite web application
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
- client_email (text, not null)
- client_address (text, not null)
- status (text, not null, default 'pending') — values: pending, confirmed, rejected (CHECK constraint enforced)
- created_at (timestamp, default now)
- UNIQUE(date, time) — prevents double booking

### availability_rules
- id (serial, PK)
- day_of_week (integer, 1=Mon .. 7=Sun)
- time (text, not null) — e.g. "10:00"
- is_available (boolean, default true)

### blocked_dates
- id (serial, PK)
- date (date, unique, not null)
- reason (text, nullable)

## API Endpoints

- `GET /api/characters` — list all characters
- `GET /api/characters/:id` — get character by ID
- `POST /api/characters` — create character (admin)
- `PUT /api/characters/:id` — update character (admin)
- `DELETE /api/characters/:id` — delete character (admin, blocked if has bookings)
- `GET /api/available-slots?date=YYYY-MM-DD[&characterId=N]` — get time slots for a date
- `POST /api/bookings` — create a booking (validates conflicts, rejects blocked dates)
- `GET /api/bookings?date=YYYY-MM-DD&status=pending|confirmed|rejected` — list bookings with optional filters
- `PATCH /api/bookings/:id/confirm` — confirm a booking (sends email if SMTP configured)
- `PATCH /api/bookings/:id/reject` — reject a booking (sends email if SMTP configured)
- `DELETE /api/bookings/:id` — delete a booking
- `GET /api/booked-dates?year=N&month=N` — booked dates in a month (includes blocked flag)
- `GET /api/blocked-dates?year=N&month=N` — list blocked dates
- `POST /api/blocked-dates` — block a date
- `DELETE /api/blocked-dates/:date` — unblock a date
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

## Website Pages

- **Home** — character picker, calendar (Lithuanian), time slots, booking button
  - Long press on "Registracija" title (800ms) → navigates to admin page
  - Blocked dates: grayed out, clickable with alert "Šią dieną nedirbame"
- **Booking Form (/booking)** — contact form (name, phone, email, address), booking summary
- **Confirmation (/confirmation)** — success screen with booking details
- **Admin (/admin)** — hidden admin panel with two tabs:
  - Registracijos: booking management with status/date filters, confirm/reject/delete
  - Laisvos dienos: calendar for blocking/unblocking dates

## UI Language

All user-facing text is in Lithuanian. No code comments.

## Scripts

- `pnpm --filter @workspace/scripts run seed` — seed sample characters
- `pnpm --filter @workspace/db run push` — push DB schema
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client code

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references
