# Meridian Pharmacy

Online pharmacy for a small chain — patient storefront and staff back office in one app.

## How it works

Patients browse the catalogue and place an order. Some products are ordinary retail items
they can buy freely; others are prescription-only and are checked against the
prescriptions the pharmacy holds on file for that patient.

An order then follows one of two paths:

- **Retail items only** → `ready` — nothing more to do, the patient collects.
- **Anything prescription-only** → `awaiting_check` — the order is held until a pharmacist
  reviews it and either **dispenses** or **rejects** it.

Staff work the other side of the same app. **Pharmacists** see the dispensing queue, all
prescriptions on file, and stock levels. **Admins** additionally manage the staff and
patient directory.

Stock is decremented at the point of order. Payment goes through a card provider that
declines anything over 100.00.

The API and the front end are served from the same process.

## Running it

**Node 20 or newer** is required. Check with `node --version`.

```
node server.js          # http://localhost:3000
npm test                # unit and API tests — no install needed
```

There is also a small end-to-end suite using Playwright:

```
npm install
npx playwright install chromium    # first time only
npm run test:e2e
```

## Accounts

| Email | Password | Role |
|---|---|---|
| admin@meridian.test | Admin123! | admin |
| rita@meridian.test | Pharma123! | pharmacist |
| omar@meridian.test | Pharma123! | pharmacist |
| john@example.com | Customer1! | customer |
| maya@example.com | Customer1! | customer |

Data is held in memory and resets when the process restarts. `POST /api/test/reset`
restores the seed data without a restart.

## Endpoints

```
POST   /api/auth/login          { email, password } -> { token, user }
POST   /api/auth/logout
GET    /api/users/me
GET    /api/users               admin only
GET    /api/users/:id
PATCH  /api/users/:id           partial update
GET    /api/products
GET    /api/prescriptions
POST   /api/orders              { items: [{ productId, quantity }] }
GET    /api/orders
GET    /api/orders/:id
POST   /api/orders/:id/check    { decision: "dispense" | "reject" }
POST   /api/test/reset
```

Authenticated calls take `Authorization: Bearer <token>`.

## Notes from the team

The suite in `tests/` was written in a hurry before the last release. It mostly passes.
Checkout was the last thing built and got the least attention.

The Playwright suite in `tests-e2e/` was added at the same time and covers the storefront.
