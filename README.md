# Femxo frontend

The Femxo frontends for [femxo-backend](../femxo-backend), as a pnpm workspace
(backend ADR 0003 keeps all frontends in this repository). There is no mock or
demo data: every screen reads femxo-backend.

| Package | What it is |
|---|---|
| `apps/web` | The website, staff sign-in, account page and the admin panel (Next.js, port 3001) |
| `apps/web-customer` | The customer storefront (Next.js, port 3002) |
| `packages/shared` | Storefront API contracts, clients, and the adapters (http, and the `/store/v1` catalog mapper) |
| `packages/ui` | Storefront design tokens and components |

## Requirements and local setup

- Node.js 24.15 or later, pnpm 11.20.
- femxo-backend running (default `http://localhost:3000`).

```powershell
pnpm install
Copy-Item apps/web/.env.example apps/web/.env.local
pnpm dev          # website + admin on 3001, storefront on 3002
```

## Configuration

| Variable | Used by | Purpose |
|---|---|---|
| `FEMXO_API_ORIGIN` | both, build time | Where femxo-backend runs. Both sites forward their API calls there, so the refresh cookie (`Path=/auth`, `SameSite=Strict`) works same-origin. Default `http://localhost:3000`. |
| `NEXT_PUBLIC_API_BASE_URL` | both, build time | Optional. Call the API origin directly (must be the same site, and listed in the API's `CORS_ORIGINS`). |
| `NEXT_PUBLIC_STORE_URL` | `apps/web` | Where the storefront runs; the landing page's "Customer sign in" links there. |

`NEXT_PUBLIC_*` values are baked into the build. Never put secrets in them.

## Admin panel (`/admin`)

Sign in with a staff account. Each module is a registry entry
(`features/admin/modules/registry.ts`) plus a service (`features/admin/services/*`)
that talks to the API. A module whose backend route does not exist shows
"Coming soon".

| Live | Backend |
|---|---|
| Dashboard | `/dashboard/*` |
| Users, Roles | `/users`, `/access/roles` |
| Products | `/catalog/admin/products` |
| Dealers, Sub-dealers | `/dealer`, `/sub-dealers` |
| Customers, Orders, Invoices | `/customers`, `/orders` (+ `/delivery`), `/billing` |
| Warehouse (stock, transfers, ledger) | `/inventory/*` |
| Finance (wallets, payouts) | `/wallets`, `/finance/payouts` |
| Prime (plans, subscriptions) | `/membership/*` |
| Reports, Notification templates, Failed jobs | `/reports/jobs`, `/notifications/templates`, `/admin/dead-letters` |
| Command center (dashboard) | `/dashboard/*`, `/approvals`, `/delivery/returns`, `/delivery/routes`, `/cod/tasks`, `/inventory/transfers` |
| Approvals (maker-checker queue) | `/approvals` |
| Delivery runs, Returns, COD recovery | `/delivery/routes`, `/delivery/returns`, `/cod/tasks` |
| Brands, Categories, Warehouses | `/catalog/brands`, `/catalog/categories`, `/inventory/warehouses` |
| Commission plans | `/commission/plans`, `/commission/versions` |
| Company Overview | `/cms/admin/sections` |
| Notification bell | `/notifications` |

Not available yet (no backend route): security events, audit log, integrations,
notification deliveries.

The admin panel's design rules are in `design-system/femxo/pages/admin.md`.

## Storefront

`apps/web-customer`, talking to the backend's `/store/v1`: catalogue, cart (server-priced, with a revision), addresses with pincode
serviceability, checkout (COD or online), Razorpay Checkout, orders with a timeline and cancelling, Prime plans, wishlist and reviews.
The browser calls `/store/v1/*` on its own origin and Next forwards it to `FEMXO_API_ORIGIN`. Razorpay's script is loaded from
`checkout.razorpay.com` only when a customer pays; the key id comes from the backend with each payment, so no payment key lives here.
Support tickets have no backend route yet and show "not available yet".

### Signing in locally

Customer sign-in is a mobile OTP. For local work the backend has a fixed code, so no SMS is needed:

1. In the backend's `.env` set `CUSTOMER_OTP_DEV_CODE=123456` (digits, exactly `CUSTOMER_OTP_LENGTH` of them) and restart the API.
   It is refused in production. See `docs/runbooks/checkout-local-setup.md` in the backend repo, which also covers the checkout warehouse
   (`pnpm --filter api seed:dev-checkout`) and `INTEGRATIONS_FAKE=true` for the fake payment provider.
2. Run the storefront (`pnpm dev:shop`, port 3002) with `FEMXO_API_ORIGIN` pointing at the API.
3. Open `/login`, enter any 10-digit mobile number that starts with 6 to 9, and enter `123456`. The code boxes follow
   `GET /store/v1/auth/config`, so the number of digits always matches the backend. A new number continues to a name step.

## Tests

```powershell
pnpm typecheck
pnpm lint
pnpm test                         # unit tests
pnpm test:e2e                     # admin against a running backend (see apps/web/e2e)
```
