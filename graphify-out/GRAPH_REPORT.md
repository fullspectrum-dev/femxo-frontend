# Graph Report - femxo-frontend  (2026-11-20)

## Corpus Check
- 428 files · ~195,702 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 5, .woff2 4, (none) 3)

## Summary
- 2893 nodes · 8467 edges · 124 communities (109 shown, 15 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 61 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7ddc0a91`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- PaymentExtras.tsx
- lookups.ts
- contracts/index.ts
- ui/src/index.ts
- Container
- shared/src/index.ts
- web-customer/package.json
- cn
- RecordRow
- web-customer/src/lib/api.ts
- Badge
- LocationPicker.tsx
- web/src/lib/api.ts
- field.api.ts
- commerce.ts
- with
- ui/package.json
- system.service.ts
- CommandCenter.tsx
- AccountOverview
- CreateDialog.tsx
- Button
- errorText
- auth/index.ts
- CartProvider.tsx
- shared.ts
- store-adapter.ts
- products-api.ts
- Sidebar.tsx
- sales.service.ts
- auth/index.ts
- Payouts.tsx
- shared.tsx
- ops.service.ts
- partners.service.ts
- DispatchPanel.tsx
- api/index.ts
- proxy.test.ts
- Button
- Topbar.tsx
- ProductListing.tsx
- shared/package.json
- finance.service.ts
- AuthShell.tsx
- stub-api.mjs
- registry.ts
- components.json
- api/auth-api.ts
- Entrepreneurs.tsx
- AdminShell.tsx
- CheckoutPage.tsx
- api/index.ts
- CompanyEditor.tsx
- [panel]/layout.tsx
- admin-ui/index.ts
- PaymentExtras.tsx
- compilerOptions
- compilerOptions
- CartValue
- ref_next
- ModulePage.tsx
- scripts
- dependencies
- PanelContext.tsx
- payments.spec.ts
- Femxo storefront design system (MASTER)
- web-customer/src/app/page.tsx
- Reports.tsx
- logistics.service.ts
- devDependencies
- web-customer/playwright.config.ts
- commerce.spec.ts
- setup.service.ts
- use-otp-settings.ts
- variants-lookup.test.ts
- ModulePage
- real-backend.spec.ts
- billing/page.tsx
- customers/page.tsx
- compilerOptions
- compilerOptions
- Femxo frontend
- web-customer/src/lib/csp.ts
- usePanel
- dealers/page.tsx
- pnpm-workspace.yaml
- products.service.ts
- ref_eslint
- finance/page.tsx
- web/package.json
- manifest.json
- constants.ts
- web/AGENTS.md
- attempt.ts
- scripts
- notifications/page.tsx
- web-customer/vercel.json
- web/vercel.json
- web/next.config.ts
- Razorpay
- web-customer/AGENTS.md
- ModulePage
- payments/page.tsx
- products/page.tsx
- web-customer/next.config.ts
- reports/page.tsx
- [module]/page.tsx
- reviews/page.tsx
- roles/page.tsx
- security/page.tsx
- offline-storage.test.ts
- sub-dealers/page.tsx
- users/page.tsx
- warehouse/page.tsx
- @femxo/shared@workspace:*
- react-dom@19.3.0
- tailwind-merge@^3.7.0
- tailwindcss@^4
- @tailwindcss/postcss@^4
- tailwind.config.ts
- web-customer/postcss.config.mjs
- web/postcss.config.mjs

## God Nodes (most connected - your core abstractions)
1. `Button` - 117 edges
2. `cn()` - 81 edges
3. `useToast()` - 76 edges
4. `errorText()` - 67 edges
5. `cn()` - 66 edges
6. `TextInput()` - 64 edges
7. `RecordRow` - 56 edges
8. `Badge()` - 53 edges
9. `Card()` - 53 edges
10. `FormField()` - 52 edges

## Surprising Connections (you probably didn't know these)
- `6. Core quick-commerce patterns` --references--> `packArtUrl()`  [INFERRED]
  design-system/femxo/MASTER.md → packages/shared/src/lib/pack-art.ts
- `makeDefault()` --calls--> `userMessage()`  [EXTRACTED]
  apps/web-customer/src/features/account/components/AddressBookPage.tsx → packages/shared/src/api/error-messages.ts
- `remove()` --calls--> `userMessage()`  [EXTRACTED]
  apps/web-customer/src/features/account/components/AddressBookPage.tsx → packages/shared/src/api/error-messages.ts
- `submit()` --calls--> `isApiError()`  [EXTRACTED]
  apps/web-customer/src/features/account/components/SupportPage.tsx → packages/shared/src/api/errors.ts
- `applyCoupon()` --calls--> `userMessage()`  [EXTRACTED]
  apps/web-customer/src/features/checkout/components/CheckoutPage.tsx → packages/shared/src/api/error-messages.ts

## Import Cycles
- None detected.

## Communities (124 total, 15 thin omitted)

### Community 0 - "PaymentExtras.tsx"
Cohesion: 0.07
Nodes (52): Detail, PaymentSummaryBanner(), ApiPage, CustomerBrief, executeRefund(), isOlder(), latestReconciliation(), paymentSummary() (+44 more)

### Community 1 - "lookups.ts"
Cohesion: 0.07
Nodes (33): allPages(), brandNames(), cache, categoryNames(), load(), Names, territoryCache, VariantInfo (+25 more)

### Community 2 - "contracts/index.ts"
Cohesion: 0.09
Nodes (37): metadata, Order(), metadata, Prime(), EMPTY, useCatalogLookup(), DATE, Load (+29 more)

### Community 3 - "ui/src/index.ts"
Cohesion: 0.06
Nodes (56): lineCeiling(), CardAction(), CartLineItem(), lineProblem(), PROBLEMS, ProductCard(), BEST_BEFORE, formatBestBefore() (+48 more)

### Community 4 - "Container"
Cohesion: 0.09
Nodes (40): CareersPage(), metadata, TEAMS, NotFound(), HomePage(), CurrentYear(), Footer(), Header() (+32 more)

### Community 5 - "shared/src/index.ts"
Cohesion: 0.08
Nodes (33): PayArgs, PaymentPhase, PHASE_TEXT, useOnlinePayment(), loadRazorpay(), RAZORPAY_SRC, Window, Payment (+25 more)

### Community 6 - "web-customer/package.json"
Cohesion: 0.05
Nodes (53): dependencies, @femxo/shared@workspace:*, @femxo/ui@workspace:*, @fontsource-variable/nunito-sans@^5.3.0, @fontsource-variable/rubik@^5.3.0, lucide-react@^1.59.0, next@16.4.6, qrcode-generator@^2.0.4 (+45 more)

### Community 7 - "cn"
Cohesion: 0.10
Nodes (26): @base-ui/react@^1.9.0, ChartCard(), ProcessSteps(), prefersReducedMotion(), StepCycle, StepTrack(), subscribeToReducedMotion(), useStepCycle() (+18 more)

### Community 8 - "RecordRow"
Cohesion: 0.13
Nodes (26): StatusKey, ButtonVariant, ConfirmKind, Cell, DatasetKey, RecordRow, emptyValues(), fieldSchema() (+18 more)

### Community 9 - "web-customer/src/lib/api.ts"
Cohesion: 0.05
Nodes (70): AccountPage(), metadata, metadata, Profile(), LoginPage(), metadata, metadata, SignupPage() (+62 more)

### Community 10 - "Badge"
Cohesion: 0.14
Nodes (48): Badge(), Drawer(), PageHeader(), ErrorState(), LiveDashboard(), PanelLink(), PagedList(), cleanPhone() (+40 more)

### Community 11 - "LocationPicker.tsx"
Cohesion: 0.15
Nodes (21): Found, LocationPicker(), LocationOption, locationOptions(), pincodeVerdict(), bihta, sikaria, whereOf() (+13 more)

### Community 12 - "web/src/lib/api.ts"
Cohesion: 0.07
Nodes (26): ApiApprovalDetail, ApprovalDetail(), messageOf(), Permission, save(), messageOf(), save(), ApiApproval (+18 more)

### Community 13 - "field.api.ts"
Cohesion: 0.11
Nodes (22): CatalogProduct, CatalogVariant, Dealer, Order, Page, PaymentSummary, PlaceOrder, PrimePlan (+14 more)

### Community 14 - "commerce.ts"
Cohesion: 0.09
Nodes (27): Loaded, CheckoutInput, OrderQuery, Timeline, CardEnvelope, Plans, PrimeApi, CancelResult (+19 more)

### Community 15 - "with"
Cohesion: 0.06
Nodes (38): env, name, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group (+30 more)

### Community 16 - "ui/package.json"
Cohesion: 0.07
Nodes (38): dependencies, clsx@^2.1.1, @femxo/shared@workspace:*, lucide-react@^1.59.0, tailwind-merge@^3.7.0, devDependencies, eslint@^9, react@19.3.0 (+30 more)

### Community 17 - "system.service.ts"
Cohesion: 0.07
Nodes (27): SERVICES, viewCache, ApiRefusal, ListQuery, Page, ApiPlan, ApiSubscription, planChoices (+19 more)

### Community 18 - "CommandCenter.tsx"
Cohesion: 0.06
Nodes (50): DashboardPage(), instant, metadata, Age, AGE_BANDS, Aging(), AGO, ago() (+42 more)

### Community 19 - "AccountOverview"
Cohesion: 0.16
Nodes (11): AccountPage(), metadata, AccountOverview(), AccountView(), Loading(), placeName(), groupPermissions(), MODULE_LABELS (+3 more)

### Community 20 - "CreateDialog.tsx"
Cohesion: 0.33
Nodes (6): IMAGE_TYPES, add(), imageProblem(), MAX_IMAGE_BYTES, MAX_IMAGES, mb()

### Community 21 - "Button"
Cohesion: 0.09
Nodes (47): metadata, Request(), metadata, Support(), metadata, Offline(), metadata, Orders() (+39 more)

### Community 22 - "errorText"
Cohesion: 0.12
Nodes (49): Card(), CardHeader(), TextInput(), BankPanel(), submit(), paise(), CustomerForm(), save() (+41 more)

### Community 23 - "auth/index.ts"
Cohesion: 0.11
Nodes (40): GENERIC_WORKSPACE, LAUNCH_PHASES, Territory, AuthField(), AuthFieldProps, deadlineIn(), FormAlert(), formatWait() (+32 more)

### Community 24 - "CartProvider.tsx"
Cohesion: 0.16
Nodes (15): applyOp(), CartOp, MAX_LINE_QUANTITY, previewOp(), toEntries(), AddToCartButton(), CartProvider(), CartResult (+7 more)

### Community 25 - "shared.ts"
Cohesion: 0.10
Nodes (18): TimelineStep, ApiCoupon, couponCreate, couponRow(), couponsService, KINDS, SOURCE_LABEL, YES_NO (+10 more)

### Community 26 - "store-adapter.ts"
Cohesion: 0.11
Nodes (30): ADR-0016, asList(), brandIndex(), BUCKETS, categoryImage(), cheapest(), createStoreAdapter(), current() (+22 more)

### Community 27 - "products-api.ts"
Cohesion: 0.08
Nodes (34): createProductsApi(), toQueryParams(), SearchApi, toLookup(), VariantInfo, VARIANTS_PER_REQUEST, VariantsResponse, Availability (+26 more)

### Community 28 - "Sidebar.tsx"
Cohesion: 0.33
Nodes (7): Sidebar(), describeAccess(), plural(), useAccessSummary(), Badges, label(), useNavBadges()

### Community 29 - "sales.service.ts"
Cohesion: 0.08
Nodes (27): lastOf(), ApiCustomer, ApiCustomerDetail, ApiInvoice, ApiOrder, APPROVAL_STEPS, customerCreate, customerEdit (+19 more)

### Community 30 - "auth/index.ts"
Cohesion: 0.10
Nodes (30): accessSchema, API_BASE_URL, AuthApiError, AuthClient, createAuthClient(), authorized(), clearToken(), refresh() (+22 more)

### Community 31 - "Payouts.tsx"
Cohesion: 0.08
Nodes (25): Balances, BillingDoc, Cadence, CommissionPlan, CreditReason, DebitReason, DocKind, DocLine (+17 more)

### Community 32 - "shared.tsx"
Cohesion: 0.14
Nodes (22): StatDelta, BarList(), ChartTable, ColumnChart(), onKeyDown(), columnPath(), MARGIN, ChartTooltip() (+14 more)

### Community 33 - "ops.service.ts"
Cohesion: 0.10
Nodes (15): ApiDeadLetter, ApiReportJob, ApiTemplate, DATE, JobStatus, labelToType, REPORT_LABEL, REPORT_NEEDS (+7 more)

### Community 34 - "partners.service.ts"
Cohesion: 0.06
Nodes (40): AADHAAR_RULE, Account, CARD_ACCEPT, CARD_TYPES, cardProblem(), DealerDetailsExtra(), GSTIN_RULE, Kyc (+32 more)

### Community 35 - "DispatchPanel.tsx"
Cohesion: 0.08
Nodes (56): CodSummary, deliveryApi, DeliveryRoute, DeliveryStop, Earnings, errorCode(), errorMessage(), FailReason (+48 more)

### Community 36 - "api/index.ts"
Cohesion: 0.09
Nodes (21): HttpAdapterOptions, ADR-0005, get(), PRODUCTS, ApiAdapter, ApiRequest, ApiResponse, isWrite() (+13 more)

### Community 37 - "proxy.test.ts"
Cohesion: 0.22
Nodes (12): PANELS, ROLE_PANEL_ORDER, buildCsp(), CSP_REPORT_ONLY, CSP_STRICT_SCRIPTS, cspHeaders(), origin(), config (+4 more)

### Community 38 - "Button"
Cohesion: 0.05
Nodes (79): PanelError(), PanelError(), Button, FormField(), useToast(), FormDialog(), CommissionLookup(), look() (+71 more)

### Community 39 - "Topbar.tsx"
Cohesion: 0.20
Nodes (15): applyTheme(), getServerThemeSnapshot(), getThemeSnapshot(), subscribeToTheme(), toggleTheme(), useIsDarkTheme(), initials(), CommandSearch() (+7 more)

### Community 40 - "ProductListing.tsx"
Cohesion: 0.17
Nodes (20): metadata, SearchPage(), FilterPanel(), Group(), priceLabel(), fromResult(), GRID, keyOf() (+12 more)

### Community 41 - "shared/package.json"
Cohesion: 0.09
Nodes (26): dependencies, zod@^4.6.7, devDependencies, eslint@^9, @types/node@^24.19.2, typescript@^5, typescript-eslint@^8.71.2, vitest@5.0.5 (+18 more)

### Community 42 - "finance.service.ts"
Cohesion: 0.10
Nodes (20): accountChangeRow(), ApiAccountChange, ApiBalances, ApiPayout, ApiWallet, MaskedAccount, maskedText(), OWNER_LABEL (+12 more)

### Community 43 - "AuthShell.tsx"
Cohesion: 0.10
Nodes (19): ChangePasswordPage(), metadata, AuthError(), ForgotPasswordPage(), metadata, STEPS, LoginPage(), metadata (+11 more)

### Community 44 - "stub-api.mjs"
Cohesion: 0.16
Nodes (20): cartView(), customer, detail(), fail(), handle(), here, itemsOf(), json() (+12 more)

### Community 45 - "registry.ts"
Cohesion: 0.06
Nodes (41): formatDate(), CHANNELS, DashRun, DataChecks(), pct(), Resolved, StockRun, CodReportBanner() (+33 more)

### Community 46 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 47 - "api/auth-api.ts"
Cohesion: 0.12
Nodes (19): SessionState, SessionValue, SignupInput, Pincode, Customer, CustomerEnvelope, LocationInput, OtpRequested (+11 more)

### Community 48 - "Entrepreneurs.tsx"
Cohesion: 0.13
Nodes (25): BIHAR_TITLE, BOARD, boardPath(), CITIES, City, corner(), DOTS, Entrepreneurs() (+17 more)

### Community 49 - "AdminShell.tsx"
Cohesion: 0.16
Nodes (17): MORE_ICON, AdminShell(), Sash(), clampWidth(), DEFAULT_WIDTH, MAX_WIDTH, MIN_WIDTH, Prefs (+9 more)

### Community 50 - "CheckoutPage.tsx"
Cohesion: 0.07
Nodes (38): Addresses(), metadata, Cart(), metadata, Checkout(), metadata, AddressBookPage(), AddressBookView() (+30 more)

### Community 51 - "api/index.ts"
Cohesion: 0.09
Nodes (34): adapter(), serverSearch(), createHttpAdapter(), HttpMethod, createAddressApi(), Created, One, STORE_BASE (+26 more)

### Community 52 - "CompanyEditor.tsx"
Cohesion: 0.13
Nodes (20): CompanyPage(), instant, metadata, ApiSection, ApiVersion, CompanyEditor(), publish(), replace() (+12 more)

### Community 53 - "[panel]/layout.tsx"
Cohesion: 0.15
Nodes (14): AdminLayout(), instant, inter, metadata, ADR-0005, AuthLayout(), generateMetadata(), instant (+6 more)

### Community 54 - "admin-ui/index.ts"
Cohesion: 0.08
Nodes (40): PanelLoading(), PanelLoading(), BadgeTone, STATUS_META, statusLabel(), ButtonProps, ButtonSize, ComingSoon() (+32 more)

### Community 55 - "PaymentExtras.tsx"
Cohesion: 0.09
Nodes (38): defaultMeta(), StepState, Timeline(), describeError(), ERROR_MESSAGES, ApprovalBrief, CopyId(), Fact() (+30 more)

### Community 56 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 57 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 59 - "ref_next"
Cohesion: 0.06
Nodes (44): ErrorBoundary(), GlobalError(), ICONS, body, display, metadata, RootLayout(), ThemeScript() (+36 more)

### Community 60 - "ModulePage.tsx"
Cohesion: 0.20
Nodes (18): SortState, applyAction(), createRecord(), listRecords(), translate(), updateRecord(), renderColumn(), CreateDialog() (+10 more)

### Community 61 - "scripts"
Cohesion: 0.11
Nodes (17): engines, node, name, packageManager, private, scripts, build, build:shop (+9 more)

### Community 62 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, clsx@^2.1.1, framer-motion@^14.2.0, @hookform/resolvers@^5.9.1, lucide-react@^1.55.0, next@16.4.6, react@19.3.0, react-hook-form@^7.90.0 (+9 more)

### Community 63 - "PanelContext.tsx"
Cohesion: 0.14
Nodes (23): MODULES, ModuleKey, NAV_GROUPS, NAV_ITEMS, NavGroup, NavItem, canOpenPanel(), homeFor() (+15 more)

### Community 64 - "payments.spec.ts"
Cohesion: 0.17
Nodes (11): API_PREFIXES, json(), mockApi(), MockOptions, MockUser, FAILED, json(), mockPayments() (+3 more)

### Community 65 - "Femxo storefront design system (MASTER)"
Cohesion: 0.12
Nodes (14): 1. Direction, 2. Colour, 3. Type, 4. Shape and spacing, 5. Motion, 6. Core quick-commerce patterns, 7. Accessibility checklist (before shipping a screen), Femxo storefront design system (MASTER) (+6 more)

### Community 66 - "web-customer/src/app/page.tsx"
Cohesion: 0.10
Nodes (30): AisleRail(), CategoryPage(), FirstPage(), generateMetadata(), generateStaticParams(), getCategoryPage(), instant, generateMetadata() (+22 more)

### Community 67 - "Reports.tsx"
Cohesion: 0.19
Nodes (15): Tabs(), Pnl, SalesRegister, Statement, monthStart(), today(), Period(), PnlView() (+7 more)

### Community 68 - "logistics.service.ts"
Cohesion: 0.15
Nodes (14): ApiReturn, ApiRoute, ApiStop, ApiTask, codTasksService, orderNumber(), orderNumbers, people() (+6 more)

### Community 69 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, eslint@^9, @playwright/test@1.64.1, shadcn@^4.21.5, @types/node@^24.19.2, @types/react@^19, @types/react-dom@^19, typescript@^5 (+9 more)

### Community 70 - "web-customer/playwright.config.ts"
Cohesion: 0.15
Nodes (6): apiPort, env, port, api, port, port

### Community 71 - "commerce.spec.ts"
Cohesion: 0.32
Nodes (4): api(), control(), FAKE, state()

### Community 72 - "setup.service.ts"
Cohesion: 0.08
Nodes (23): payoutRow(), subscriptionRow(), invoiceRow(), ApiBrand, ApiCategory, ApiPlan, ApiVersion, ApiWarehouse (+15 more)

### Community 73 - "use-otp-settings.ts"
Cohesion: 0.43
Nodes (5): DEFAULT_OTP, OtpSettings, otpSettingsFrom(), useOtpSettings(), AuthConfig

### Community 74 - "variants-lookup.test.ts"
Cohesion: 0.21
Nodes (12): GET(), SHAPES, escapeXml(), lines(), packArtUrl(), PackShape, packShape(), renderPackSvg() (+4 more)

### Community 75 - "ModulePage"
Cohesion: 0.14
Nodes (14): ApprovalsPage(), instant, metadata, instant, IntegrationsPage(), metadata, instant, metadata (+6 more)

### Community 76 - "real-backend.spec.ts"
Cohesion: 0.18
Nodes (5): FAKE_RAZORPAY, randomMobile(), signIn(), STORE_BANNERS, PUBLIC_DIR

### Community 77 - "billing/page.tsx"
Cohesion: 0.50
Nodes (3): BillingPage(), instant, metadata

### Community 78 - "customers/page.tsx"
Cohesion: 0.50
Nodes (3): CustomersPage(), instant, metadata

### Community 79 - "compilerOptions"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, resolveJsonModule, skipLibCheck (+4 more)

### Community 80 - "compilerOptions"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, resolveJsonModule (+4 more)

### Community 81 - "Femxo frontend"
Cohesion: 0.25
Nodes (7): Admin panel (`/admin`), Configuration, Femxo frontend, Requirements and local setup, Signing in locally, Storefront, Tests

### Community 82 - "web-customer/src/lib/csp.ts"
Cohesion: 0.27
Nodes (7): buildCsp(), CSP_REPORT_ONLY, CSP_STRICT_SCRIPTS, cspHeaders(), origin(), config, proxy()

### Community 83 - "usePanel"
Cohesion: 0.13
Nodes (25): isStatusKey(), StatusBadge(), COUNT, DATE, DATE_TIME, formatDateTime(), formatINRExact(), formatINRTick() (+17 more)

### Community 84 - "dealers/page.tsx"
Cohesion: 0.50
Nodes (3): DealersPage(), instant, metadata

### Community 85 - "pnpm-workspace.yaml"
Cohesion: 0.18
Nodes (10): allowBuilds, esbuild, unrs-resolver, peerDependencies, overrides, fast-uri, packageExtensions, eslint-config-next (+2 more)

### Community 86 - "products.service.ts"
Cohesion: 0.07
Nodes (27): FormFieldSpec, brandChoices(), categoryChoices(), ApiImage, ApiProduct, ApiVariant, barcodeField, coreFields (+19 more)

### Community 88 - "finance/page.tsx"
Cohesion: 0.50
Nodes (3): FinancePage(), instant, metadata

### Community 89 - "web/package.json"
Cohesion: 0.22
Nodes (8): class-variance-authority@^0.7.1, eslint-config-next@16.4.6, eslint-config-next, name, private, type, version, class-variance-authority

### Community 90 - "manifest.json"
Cohesion: 0.22
Nodes (8): background_color, description, display, icons, name, short_name, start_url, theme_color

### Community 91 - "constants.ts"
Cohesion: 0.12
Nodes (12): bodyFont, displayFont, InlineScripts(), metadata, RootLayout(), STRUCTURED_DATA, viewport, CAPABILITIES (+4 more)

### Community 93 - "attempt.ts"
Cohesion: 0.60
Nodes (3): createAttemptKeys(), signatureOf(), input

### Community 94 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, dev, lint, start, test, test:e2e, typecheck

### Community 95 - "notifications/page.tsx"
Cohesion: 0.50
Nodes (3): instant, metadata, NotificationsPage()

### Community 96 - "web-customer/vercel.json"
Cohesion: 0.33
Nodes (5): build, env, ENABLE_EXPERIMENTAL_COREPACK, framework, $schema

### Community 97 - "web/vercel.json"
Cohesion: 0.33
Nodes (5): build, env, ENABLE_EXPERIMENTAL_COREPACK, framework, $schema

### Community 98 - "web/next.config.ts"
Cohesion: 0.40
Nodes (4): API_PREFIXES, apiOrigin, nextConfig, SECURITY_HEADERS

### Community 101 - "ModulePage"
Cohesion: 0.50
Nodes (3): instant, metadata, PrimePage()

### Community 102 - "payments/page.tsx"
Cohesion: 0.50
Nodes (3): instant, metadata, PaymentsPage()

### Community 103 - "products/page.tsx"
Cohesion: 0.50
Nodes (3): instant, metadata, ProductsPage()

### Community 104 - "web-customer/next.config.ts"
Cohesion: 0.50
Nodes (3): BASE_HEADERS, imageUrl, nextConfig

### Community 105 - "reports/page.tsx"
Cohesion: 0.50
Nodes (3): instant, metadata, ReportsPage()

### Community 106 - "[module]/page.tsx"
Cohesion: 0.20
Nodes (13): generateMetadata(), generateStaticParams(), instant, PanelModulePage(), Params, resolve(), panelModules(), DeliveryScreen (+5 more)

### Community 107 - "reviews/page.tsx"
Cohesion: 0.50
Nodes (3): instant, metadata, ReviewsPage()

### Community 108 - "roles/page.tsx"
Cohesion: 0.50
Nodes (3): instant, metadata, RolesPage()

### Community 109 - "security/page.tsx"
Cohesion: 0.50
Nodes (3): instant, metadata, SecurityPage()

### Community 110 - "offline-storage.test.ts"
Cohesion: 0.24
Nodes (6): claimOfflineQueues(), clearOfflineQueues(), OFFLINE_KEYS, localStorage, queuedOrder, store

### Community 111 - "sub-dealers/page.tsx"
Cohesion: 0.50
Nodes (3): instant, metadata, SubDealersPage()

### Community 112 - "users/page.tsx"
Cohesion: 0.50
Nodes (3): instant, metadata, UsersPage()

### Community 113 - "warehouse/page.tsx"
Cohesion: 0.50
Nodes (3): instant, metadata, WarehousePage()

## Knowledge Gaps
- **13 isolated node(s):** `ADR-0020`, `ADR-0005`, `ADR-0020`, `ADR-0005`, `ADR-0005` (+8 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 945 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `qrcode-generator` connect `web-customer/package.json` to `web-customer/src/lib/api.ts`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **What connects `ADR-0020`, `ADR-0005`, `ADR-0020` to the rest of the system?**
  _13 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PaymentExtras.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `cn` to `shared.tsx`, `Reports.tsx`, `Container`, `Button`, `Topbar.tsx`, `Badge`, `AuthShell.tsx`, `CommandCenter.tsx`, `AccountOverview`, `auth/index.ts`, `PaymentExtras.tsx`, `admin-ui/index.ts`, `errorText`, `Sidebar.tsx`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Should `lookups.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07051282051282051 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Button` to `cn`, `RecordRow`, `Badge`, `web/src/lib/api.ts`, `CommandCenter.tsx`, `CreateDialog.tsx`, `errorText`, `Payouts.tsx`, `partners.service.ts`, `DispatchPanel.tsx`, `registry.ts`, `CompanyEditor.tsx`, `admin-ui/index.ts`, `PaymentExtras.tsx`, `ModulePage.tsx`, `PanelContext.tsx`, `Reports.tsx`, `ModulePage`, `usePanel`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `contracts/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08635703918722787 - nodes in this community are weakly interconnected._