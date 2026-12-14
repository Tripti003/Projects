# Blood Donor Connect

**Every Drop Connects a Life.**

Blood Donor Connect is a full-stack healthcare coordination web application connecting **Blood Donors**, **Patients / Requesters**, **Hospitals**, **Blood Banks**, and **System Administrators** in a single role-based platform.

---

## Problem Statement

Emergency and scheduled blood transfusions frequently experience coordination delays caused by fragmented communication between hospitals, blood banks, patients, and voluntary donors:
- Blood inventory availability and upcoming unit expirations are tracked in disconnected spreadsheets rather than real-time systems.
- Patients and hospitals struggle to identify ABO/Rh-compatible available donors rapidly without compromising donor privacy.
- Voluntary donors often lack visibility into their recovery cooldown period or nearby urgent needs matching their blood group.
- Hospital and blood bank onboarding lacks centralized verification and auditable activity logging.

## Proposed Solution

Blood Donor Connect unifies the blood donation lifecycle inside a multi-role SaaS web application built with React, TypeScript, Express, and PostgreSQL:
- **Real-Time Compatibility Engine**: Automatically pairs recipient blood groups (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`) with medically compatible donor groups and prioritizes nearby availability.
- **Privacy-First Coordination**: Exposes only masked donor summaries on public/patient search endpoints while allowing authorized hospitals and blood banks to coordinate alerts cleanly.
- **Batch & Expiry Inventory Control**: Tracks cold-chain blood batches with collection/expiry dates, negative-stock prevention, and FIFO unit dispatch.
- **Configurable Recovery Guard**: Tracks donor donation history and computes configurable recovery waiting intervals (default 90 days, subject to medical screening and blood bank approval).
- **Strict Role-Based Access Control (RBAC)**: Enforces JWT bearer authentication, bcrypt password hashing, OTP verification flows, and admin-only facility verification.

---

## Features

- **Public Network & Landing Experience**:
  - Live network readiness counters (labeled clearly when running in demo/memory mode vs. PostgreSQL)
  - Interactive 8-blood-group ABO/Rh donor/recipient compatibility explorer
  - Live emergency blood requests feed & compatible donor modal
  - Public privacy-masked Donor, Hospital, and Blood Bank directory
- **Authentication & Verification**:
  - Role-specific registration for Donors, Patients, Hospitals, and Blood Banks (public Administrator registration is blocked)
  - Bcrypt password hashing, password visibility toggles, and Zod schema validation
  - 6-digit OTP verification, resend flow, and OTP-verified password reset (supports external SMTP/SMS or honest local dev fallback mode)
- **Donor Dashboard**:
  - Profile completion progress, profile editor, one-click availability toggle, 90-day recovery eligibility countdown card, nearby urgent blood request responses, donation history table, and alert settings
- **Patient / Requester Dashboard**:
  - Emergency blood request creation, live status lifecycle tracking (`open`, `searching`, `donor_responded`, `matched`, `in_transit`, `fulfilled`, `cancelled`), privacy-safe donor search, blood bank stock lookup, and masked coordination messages
- **Blood Bank Operations Dashboard**:
  - Stock cards across all 8 blood groups, batch-level inventory table, add/update/discard batch actions with negative-stock prevention, donation logging, low-stock & <=7-day expiry alerts, FIFO request dispatch, bar charts, and CSV monthly reports
- **Hospital Trauma & OR Desk**:
  - Emergency blood request creation, patient case references, compatible donor search & alerts, donor pledge scheduling, regional blood bank availability overview, and notifications
- **Administrator Governance Console**:
  - Live platform statistics, user search/suspension controls, Hospital & Blood Bank verification queue with confirmation dialogs, monthly activity charts, audit trail viewer, and governance settings (including configurable donor eligibility interval)

---

## User Roles

| Role | Access Scope |
| --- | --- |
| **Donor** (`donor`) | Manage profile, toggle availability, monitor recovery interval, respond to compatible blood requests |
| **Patient / Requester** (`patient`) | Submit and track/cancel own blood requests, search compatible anonymized donors & blood bank stock |
| **Blood Bank Staff** (`blood_bank`) | Manage batches, record screened donations, monitor expiries, dispatch units FIFO, export reports |
| **Hospital** (`hospital`) | Submit emergency/trauma orders, search compatible donors, alert/schedule responders, view regional stock |
| **Administrator** (`admin`) | Verify/reject hospitals and blood banks, suspend/reactivate accounts, configure governance rules, review audit logs |

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), React Router DOM 7, Lucide React
- **Backend**: Node.js (`>=20.0.0`), Express 4, TypeScript, Zod, `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `morgan`, `dotenv`
- **Database**: PostgreSQL (`pg`) with SQL migrations (`001`–`004`) and automatic seeded in-memory repository fallback (`DB_MODE=auto`) for local development without a running PostgreSQL service

---

## Project Folder Structure

```text
blood-donor-connect/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── components/
│       │   ├── illustrations/    # Healthcare SVGs & brand logo
│       │   └── ui/               # Badge, Button, Card, EmptyState, FormField, Modal, StatCard
│       ├── config/               # Client environment config
│       ├── context/              # AuthContext & ToastContext
│       ├── design-system/        # Color, typography & spacing tokens
│       ├── features/
│       │   └── portals/
│       │       ├── admin/        # Admin user, verification, charts & governance panels
│       │       ├── blood-bank/   # Inventory batches, donations, expiry, requests & reports
│       │       ├── donor/        # Overview, profile, requests, history & settings
│       │       ├── hospital/     # Emergency forms, request tracking, donor matching & alerts
│       │       └── patient/      # Request creation, donor/bank search & tracking
│       ├── layouts/              # PublicLayout & PortalLayout
│       ├── pages/                # HomePage, DirectoryPage, RequestsPage, PortalPage, LegalPage, NotFoundPage
│       │   └── auth/             # LoginPage, RegisterPage, VerifyOtpPage, ForgotPasswordPage
│       ├── routes/               # AppRouter & ProtectedRoute
│       ├── services/             # apiClient & networkService
│       ├── styles/               # globals.css & tokens.css
│       └── types/                # Frontend domain & API types
└── server/
    ├── .env.example
    ├── package.json
    └── src/
        ├── config/               # Zod-validated environment configuration
        ├── controllers/          # authController & networkController
        ├── db/
        │   ├── migrations/       # 001_initial_schema.sql .. 004_complete_relational_tables.sql
        │   ├── memoryStore.ts    # Seeded local in-memory store
        │   ├── migrate.ts        # Migration runner
        │   ├── pool.ts           # PostgreSQL connection pool
        │   └── seed.sql          # SQL seed data
        ├── middleware/           # authMiddleware (JWT/RBAC) & errorHandler
        ├── models/               # Relational table constants & SQL row mappers
        ├── repositories/         # MemoryDataRepository & PostgresDataRepository
        ├── routes/               # authRoutes & networkRoutes
        ├── services/             # authService, donorService, requestService, inventoryService, adminService
        ├── types/                # Backend domain interfaces
        └── utils/                # ABO/Rh compatibility matrix, asyncHandler & typed AppError classes
```

---

## Installation Instructions

1. **Prerequisites**:
   - Node.js `>= 20.0.0` and `npm`
   - Optional for persistent database storage: PostgreSQL `14+`
2. **Clone the repository and install dependencies**:
   ```bash
   git clone <your-repository-url>
   cd blood-donor-connect
   npm install
   ```

---

## How to Run Frontend and Backend

### Run Both Servers Concurrently (Recommended for Development)
```bash
npm run dev
```
- **Frontend Web App**: `http://localhost:5173`
- **Backend API Server**: `http://localhost:4000/api/v1/health` (proxied automatically via `/api` on port `5173`)

### Run Separately
```bash
# Backend API only
npm run dev:server

# Frontend Vite app only
npm run dev:client
```

### Database Migrations, Typecheck & Production Build
```bash
# Run PostgreSQL SQL migrations (001 through 004)
npm run db:migrate

# Typecheck both workspaces
npm run typecheck

# Build server and client for production
npm run build

# Start compiled production server
npm start
```

---

## Environment Variable Setup Instructions

Never commit real `.env` files to version control. Copy the provided `.env.example` templates:

1. **Server (`server/.env`, copied from `server/.env.example`)**:
   ```env
   NODE_ENV=development
   PORT=4000
   CORS_ORIGIN=http://localhost:5173
   JWT_SECRET=replace-with-a-strong-random-64-character-secret
   DB_MODE=auto
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/blood_donor_connect
   DONOR_ELIGIBILITY_DAYS=90

   # Optional external OTP delivery providers (leave blank for local dev OTP preview)
   SMTP_HOST=
   SMTP_PORT=587
   SMTP_USER=
   SMTP_PASS=
   SMS_PROVIDER_KEY=
   ```
   - `DB_MODE=auto` connects to PostgreSQL when available and falls back to the seeded in-memory store when PostgreSQL is unavailable locally.
   - In `NODE_ENV=production`, you must set a strong custom `JWT_SECRET` (the server refuses startup with the default development secret, disables `/api/v1/auth/demo-login`, and strips `devOtpPreview` from API responses).

2. **Client (`client/.env`, copied from `client/.env.example`)**:
   ```env
   VITE_API_BASE_URL=/api/v1
   VITE_APP_NAME=Blood Donor Connect
   ```

---

## Future Enhancements

- External transactional email (`nodemailer` / SendGrid / SES) and SMS (`Twilio`) transport adapters wired to `SMTP_*` and `SMS_PROVIDER_KEY`
- Real-time WebSocket / Server-Sent Events (SSE) dispatch notifications for critical hospital blood orders
- Geocoding & Haversine radius matching across regional blood banks and eligible donor coordinates
- Scheduled cron jobs for expiring unit alerts and automated donor recovery reminders
- Automated unit, integration, and end-to-end Playwright CI test pipeline via GitHub Actions
