import { expect, test } from "@playwright/test";
import type { APIRequestContext, Page } from "@playwright/test";

/*
 * Campaigns on the home page (ADR 0022) against e2e/stub-api.mjs: POST /__campaign picks what GET /store/v1/home answers.
 * Serial: the campaign is one switch on the shared stub.
 */
test.describe.configure({ mode: "serial" });

const WIDTHS = [375, 768, 1024, 1440];
const api = () => `http://127.0.0.1:${process.env.E2E_API_PORT}`;
const setCampaign = (request: APIRequestContext, name: "none" | "missing" | "diwali") => request.post(`${api()}/__campaign`, { data: { name } });
// No delivery-time claim of any kind while the backend sends eta: null (Phase 7).
const ETA_TEXT = /\bETA\b|\barriv(?:es|ing|al)\b|\bdelivery (?:in|by)\b|\b\d+\s*(?:mins?|minutes|hrs?|hours)\b/i;

test.afterAll(async ({ request }) => {
  await setCampaign(request, "none");
});

/** Reloads the home page until `ready` holds: the layout is cached for a second or so, then refreshed in the background. */
async function homeUntil(page: Page, ready: () => Promise<void>) {
  await expect(async () => {
    await page.goto("/");
    await ready();
  }).toPass({ timeout: 30_000 });
}

/** The page doesn't scroll sideways; on failure, names the elements that stick out past the right edge. */
async function expectNoHorizontalScroll(page: Page) {
  const found = await page.evaluate(() => {
    const edge = document.documentElement.clientWidth;
    // Cards inside a rail that scrolls by itself are past the edge on purpose.
    const clipped = (el: Element) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible") return true;
      return false;
    };
    const out = [...document.body.querySelectorAll("*")]
      .filter((el) => el.getBoundingClientRect().right > edge + 0.5 && !clipped(el))
      .slice(0, 5)
      .map((el) => `<${el.tagName.toLowerCase()} class="${el.getAttribute("class") ?? ""}"> right=${Math.round(el.getBoundingClientRect().right)}`);
    return { overflow: document.documentElement.scrollWidth - edge, width: edge, out };
  });
  expect(found.overflow, `scrolls sideways at ${found.width}px: ${found.out.join(" | ")}`).toBeLessThanOrEqual(0);
}

const expectUsualHome = async (page: Page) => {
  await expect(page.getByRole("heading", { name: "Daily needs, delivered across Bihar." })).toBeVisible({ timeout: 1000 });
  await expect(page.locator("[data-campaign]")).toHaveCount(0);
  await expect(page.getByTestId("theme-strip")).toHaveCount(0);
  await expect(page.getByTestId("campaign-hero")).toHaveCount(0);
};

for (const name of ["none", "missing"] as const) {
  test(`with no campaign (${name}), the home page is the usual one at every width`, async ({ page, request }) => {
    await setCampaign(request, name);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await homeUntil(page, () => expectUsualHome(page));
      await expectNoHorizontalScroll(page);
      expect(await page.locator("body").innerText()).not.toMatch(ETA_TEXT);
    }
  });
}

test("a live Diwali campaign themes the home page and shows its placements at every width", async ({ page, context, request }) => {
  await setCampaign(request, "diwali");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await homeUntil(page, () => expect(page.getByTestId("campaign-hero")).toBeVisible({ timeout: 1000 }));
    await expect(page.locator('[data-campaign="diwali"]')).toHaveCount(1);
    await expect(page.getByTestId("theme-strip")).toContainText("Diwali Dhamaka");
    await expect(page.getByRole("heading", { name: "Light up your Diwali" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Shop Diwali/ })).toHaveAttribute("href", "/c/staples");
    await expect(page.getByRole("button", { name: "Copy coupon code DIWALI10" })).toContainText("10% off up to ₹100 on orders above ₹500");
    await expect(page.getByTestId("flash-deal").getByRole("timer")).toHaveText(/^\d{2}:\d{2}:\d{2}$/);
    await expect(page.getByRole("heading", { name: "Festive staples" })).toBeVisible();
    // A signed-out shopper is not a Prime member, so the Prime-only rail stays hidden.
    await expect(page.getByRole("heading", { name: "Prime Diwali picks" })).toHaveCount(0);
    await expectNoHorizontalScroll(page);
    expect(await page.locator("body").innerText()).not.toMatch(ETA_TEXT);
  }
  await page.getByRole("button", { name: "Copy coupon code DIWALI10" }).click();
  await expect(page.getByText("Copied DIWALI10. Apply it at checkout.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("DIWALI10");
});

test("a campaign starts and ends on the running site, without a new build", async ({ page, request }) => {
  await setCampaign(request, "none");
  await homeUntil(page, () => expectUsualHome(page));
  await setCampaign(request, "diwali");
  await homeUntil(page, () => expect(page.getByTestId("theme-strip")).toBeVisible({ timeout: 1000 }));
  await setCampaign(request, "none");
  await homeUntil(page, () => expectUsualHome(page));
});
