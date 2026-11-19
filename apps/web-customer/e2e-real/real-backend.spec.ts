import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/*
 * Customer flows against the real backend (see playwright.real.config.ts for what must be running). Each spec signs in as a brand-new
 * customer with a random mobile number and the backend's fixed development code, so runs never collide.
 */
const OTP = process.env.E2E_OTP_CODE ?? "123456";
const PINCODE = process.env.E2E_PINCODE;
const FAKE_RAZORPAY = readFileSync(path.join(import.meta.dirname, "..", "e2e", "fake-razorpay.js"), "utf8");

const randomMobile = () => `9${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`;

/** Signs in through the real form: mobile, the dev code, then a name for a new customer. */
async function signIn(page: Page, name = "E2E Customer") {
  await page.goto("/login");
  await page.getByLabel("Mobile number").fill(randomMobile());
  await page.getByRole("button", { name: "Get OTP" }).click();
  const boxes = page.getByRole("group", { name: /-digit code$/ }).getByRole("textbox");
  await expect(boxes.first()).toBeVisible();
  const count = await boxes.count();
  expect(count).toBe(OTP.length); // the boxes follow /auth/config, which must agree with the dev code's length
  await boxes.first().click();
  await page.keyboard.type(OTP);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** Opens the first product in the catalogue and returns its page's add button name. */
async function firstProduct(page: Page) {
  await page.goto("/");
  const link = page.locator('a[href^="/p/"]').first();
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  await page.goto(href!);
  return page.getByRole("button", { name: /^Add to cart: / }).first();
}

test("sign in with the development OTP; the code boxes follow /auth/config", async ({ page }) => {
  await signIn(page);
  await page.goto("/account");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("cart: add from a product page, names come from /catalog/variants, steppers and remove write the real cart", async ({ page }) => {
  await signIn(page);
  const add = await firstProduct(page);
  await add.click();
  await expect(page.getByText("Added to cart")).toBeVisible();
  await page.goto("/cart");
  const line = page.getByTestId("cart-line");
  await expect(line).toHaveCount(1);
  // A real name and price, not "Item no longer listed".
  await expect(line).not.toContainText("Item no longer listed");
  await expect(page.getByTestId("bill-total")).toHaveText(/₹/);
  const before = await page.getByTestId("bill-total").innerText();
  await line.getByRole("button", { name: /Increase quantity/ }).click();
  await expect(page.getByTestId("bill-total")).not.toHaveText(before);
  await page.reload(); // the cart lives on the server: it survives a reload
  await expect(page.getByTestId("cart-line")).toHaveCount(1);
  await expect(page.getByTestId("cart-line").locator("output")).toHaveText("2");
  await page.getByTestId("cart-line").getByRole("button", { name: /^Remove/ }).click();
  await expect(page.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
});

test("checkout page reads the backend's COD limits and shows an empty address book for a new customer", async ({ page }) => {
  await signIn(page);
  await (await firstProduct(page)).click();
  await expect(page.getByText("Added to cart")).toBeVisible();
  await page.goto("/checkout");
  await expect(page.getByRole("heading", { name: "Delivery address" })).toBeVisible();
  await expect(page.getByText("Add an address to deliver to.")).toBeVisible();
  // From GET /checkout/config: either the COD cap is stated, or COD says why it is off.
  await expect(page.getByTestId("method-note-cod")).toContainText(/per order|isn't available/);
  await expect(page.getByRole("button", { name: /Pay |Place order/ }).first()).toBeDisabled();
});

test("reviews: a customer who never received the product is told so instead of being offered the form", async ({ page }) => {
  await signIn(page);
  await firstProduct(page);
  await expect(page.getByText("You can review this once it has been delivered to you.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Write a review" })).toBeHidden();
});

test("address: an unknown pincode is said so before saving", async ({ page }) => {
  await signIn(page);
  await page.goto("/account/addresses");
  await page.getByRole("button", { name: "Add a new address" }).click();
  const form = page.getByRole("form", { name: "Add an address" });
  await form.getByLabel("Pincode").fill("100001");
  await expect(form.getByText(/don't recognise the pincode 100001|don't deliver to 100001/)).toBeVisible();
});

test.describe("with a pincode the backend serves (E2E_PINCODE)", () => {
  test.skip(!PINCODE, "set E2E_PINCODE to a pincode the backend knows and serves (territory import with pincodes plus a covering Dealer)");

  async function addAddress(page: Page) {
    await page.goto("/account/addresses");
    await page.getByRole("button", { name: "Add a new address" }).click();
    const form = page.getByRole("form", { name: "Add an address" });
    await form.getByLabel("Full name").fill("E2E Customer");
    await form.getByLabel("Mobile number").fill("9876500000");
    await form.getByLabel("House no., building, street").fill("1 Test Road");
    await form.getByLabel("Pincode").fill(PINCODE!);
    await expect(form.getByText(`We deliver to ${PINCODE}.`)).toBeVisible();
    await form.getByRole("radio").first().check();
    await form.getByRole("button", { name: "Save address" }).click();
    await expect(page.getByTestId("address")).toHaveCount(1);
  }

  test("COD checkout end to end, then cancel the order", async ({ page }) => {
    await signIn(page);
    await addAddress(page);
    await (await firstProduct(page)).click();
    await expect(page.getByText("Added to cart")).toBeVisible();
    await page.goto("/checkout");
    await page.getByRole("radio", { name: /Cash on delivery/ }).check();
    await page.getByRole("button", { name: "Place order" }).first().click();
    await expect(page).toHaveURL(/\/orders\/[0-9a-f]{24}\?placed=1/);
    await expect(page.getByTestId("order-confirmation")).toBeVisible();
    await page.getByRole("button", { name: "Cancel order" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Yes, cancel it" }).click();
    await expect(page.getByTestId("order-status")).toHaveText("Cancelled");
  });

  test("online checkout: the backend creates the Razorpay order; a closed window leaves it payable", async ({ page }) => {
    await page.route("https://checkout.razorpay.com/v1/checkout.js", (route) => route.fulfill({ contentType: "text/javascript", body: FAKE_RAZORPAY }));
    await page.addInitScript(() => ((window as unknown as { __rzpModes: string[] }).__rzpModes = ["dismiss"]));
    await signIn(page);
    await addAddress(page);
    await (await firstProduct(page)).click();
    await expect(page.getByText("Added to cart")).toBeVisible();
    await page.goto("/checkout");
    await page.getByRole("button", { name: /^Pay ₹/ }).first().click();
    await expect(page.getByTestId("pay-outcome")).toContainText("closed the payment window");
    const opened = await page.evaluate(() => (window as unknown as { __rzpOpened?: { key: string; order_id: string }[] }).__rzpOpened);
    expect(opened?.[0]?.order_id).toMatch(/^order_/); // a real provider order id from the backend
    expect(opened?.[0]?.key).toMatch(/^rzp_/);
    await page.getByRole("link", { name: "View order" }).click();
    await expect(page.getByTestId("order-status")).toHaveText("Awaiting payment");
  });
});
