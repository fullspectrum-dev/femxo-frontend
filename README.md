# Femxo frontend

The Femxo frontends for [femxo-backend](../femxo-backend), as an npm workspace
(backend ADR 0003 keeps all frontends in this repository). There is no mock or
demo data: every screen reads femxo-backend.

| Package | What it is |
|---|---|
| `apps/web` | The website, staff sign-in, account page and the admin panel (Next.js, port 3000) |
| `apps/web-customer` | The customer storefront (Next.js, port 3002) |
| `packages/shared` | Storefront API contracts, clients, and the adapters (http, and the `/store/v1` catalog mapper) |
| `packages/ui` | Storefront design tokens and components |

Inside each app's `src/`:

| Folder | What goes there |
|---|---|
| `app/` | Routes only: pages, layouts and what a single route needs |
| `features/<name>/` | One business area: its screens, hooks and API calls. In `apps/web`, `panel` holds what all staff panels share and `landing` is the public home page |
| `components/` | Reusable UI with no business logic (`apps/web`) |
| `lib/` | Small helpers; never imports from `features/` |

## Requirements and local setup

- Node.js 24.15 or later (npm comes with it).
- femxo-backend running (default `http://localhost:8000`).

```powershell
npm install
Copy-Item apps/web/.env.example apps/web/.env.local
Copy-Item apps/web-customer/.env.example apps/web-customer/.env.local
npm run dev       # website + admin on 3000, storefront on 3002
```

## Configuration

| Variable | Used by | Purpose |
|---|---|---|
| `FEMXO_API_ORIGIN` | both, build time | Where femxo-backend runs. Both sites forward their API calls there, so the refresh cookie (`Path=/auth`, `SameSite=Strict`) works same-origin. Required for production builds; `http://localhost:8000` in development. The storefront also reads it at run time. |
| `NEXT_PUBLIC_API_BASE_URL` | both, build time | Optional. Call the API origin directly (must be the same site, and listed in the API's `CORS_ORIGINS`). |
| `NEXT_PUBLIC_STORE_URL` | `apps/web`, build time | Where the storefront runs; the landing page's "Customer sign in" links there. |
| `FEMXO_IMAGE_ORIGIN` | both, build and run time | Where uploaded images are served from (the backend's `S3_PUBLIC_BASE_URL` origin). Without it product pictures are blocked. |
| `FEMXO_UPLOAD_ORIGIN` | `apps/web`, run time | S3 bucket origins the browser uploads to (space- or comma-separated). Without it image and KYC uploads are blocked. |
| `NEXT_PUBLIC_SITE_URL` | `apps/web-customer`, build time | Public address of the storefront: canonical links, sitemap, JSON-LD. |
| `NEXT_PUBLIC_ALLOW_INDEXING` | `apps/web-customer`, build time | `true` only in production; otherwise search engines are told to stay out. |
| `CSP_REPORT_ONLY` | both, run time | `true` reports Content-Security-Policy violations instead of blocking. For debugging only. |

`NEXT_PUBLIC_*` values are baked into the build. Never put secrets in them.

## Deployment

Each site deploys on its own: as a Vercel project (root directory `apps/web` or `apps/web-customer`) or as a Docker image from the
one `Dockerfile`; its header has the build command for each. Rewrites and `NEXT_PUBLIC_*` are baked in, so build one image per environment.

1. Set the variables above. `FEMXO_API_ORIGIN`, `FEMXO_IMAGE_ORIGIN` and `FEMXO_UPLOAD_ORIGIN` are the ones that break pages when wrong.
2. In the backend, allow both sites' origins in the S3 buckets' CORS rules (browser uploads) and leave `CUSTOMER_OTP_DEV_CODE` and `INTEGRATIONS_FAKE` unset.
3. Deploy, then check `/healthz` (answers `ok`; it does not test the backend), a staff sign-in, and one storefront order.
4. To roll back, redeploy the previous image or Vercel deployment. The sites keep no state of their own.

## Admin panel (`/admin`)

Sign in with a staff account. Each module is an entry
in `features/admin/modules/specs/<area>.ts` (listed in `registry.ts`) plus a service (`features/admin/services/*`)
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
| Audit log, Security events, Integrations | `/admin/audit-logs`, `/admin/security-events`, `/admin/integrations` |
| Notification deliveries | `/notifications/deliveries` |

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
   (`npm run seed:dev-checkout -w api`) and `INTEGRATIONS_FAKE=true` for the fake payment provider.
2. Run the storefront (`npm run dev:shop`, port 3002) with `FEMXO_API_ORIGIN` pointing at the API.
3. Open `/login`, enter any 10-digit mobile number that starts with 6 to 9, and enter `123456`. The code boxes follow
   `GET /store/v1/auth/config`, so the number of digits always matches the backend. A new number continues to a name step.

## Tests

```powershell
npm run typecheck
npm run lint
npm test                                       # unit tests
npm run test:e2e                               # both sites on production builds, backend mocked (needs no API)
npm run test:e2e:real -w @femxo/web-customer   # storefront against a running backend
```
