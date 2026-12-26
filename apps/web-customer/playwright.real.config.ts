import { execFileSync } from "node:child_process";
import { defineConfig, devices } from "@playwright/test";

/*
 * E2E against the REAL femxo-backend (not the stub). Run it with `pnpm --filter @femxo/web-customer test:e2e:real`.
 *
 * Needs a backend running locally (see docs/runbooks/checkout-local-setup.md in the backend repo, and the README's "Signing in locally"):
 *   - MongoDB (replica set), Redis and S3 up; the API on E2E_API_ORIGIN (default http://127.0.0.1:8000);
 *   - CUSTOMER_OTP_DEV_CODE set on the API (default 123456; override with E2E_OTP_CODE) and the CUSTOMER_OTP_* rules set;
 *   - CHECKOUT_DEFAULT_WAREHOUSE_ID set, and stock in that warehouse, for checkout;
 *   - for the address and checkout specs: a pincode the backend knows and serves (territory import with a pincode column plus a Dealer
 *     covering it). Give it as E2E_PINCODE; without it those specs are skipped, not faked.
 * Razorpay's script is replaced by e2e/fake-razorpay.js, so no real card or bank page is involved.
 */
function freePort(): number {
  const script = "const s=require('net').createServer();s.listen(0,'127.0.0.1',()=>{process.stdout.write(String(s.address().port));s.close()})";
  return Number(execFileSync(process.execPath, ["-e", script], { encoding: "utf8" }));
}
process.env.E2E_PORT ||= String(freePort());
const port = Number(process.env.E2E_PORT);
const api = (process.env.E2E_API_ORIGIN ?? "http://127.0.0.1:8000").replace(/\/$/, "");
const baseURL = `http://127.0.0.1:${port}`;
const build = process.env.E2E_SKIP_BUILD ? "" : "pnpm exec next build && ";

export default defineConfig({
  testDir: "./e2e-real",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  expect: { timeout: 20_000 },
  timeout: 90_000,
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `${build}pnpm exec next start --hostname 127.0.0.1 --port ${port}`,
    url: `${baseURL}/login`,
    timeout: 300_000,
    reuseExistingServer: false,
    env: { NEXT_DIST_DIR: ".next-e2e-real", FEMXO_API_ORIGIN: api, NEXT_TELEMETRY_DISABLED: "1" },
  },
});
