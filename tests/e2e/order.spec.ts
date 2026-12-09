import { expect, test } from "@playwright/test";

// Needs a configured Supabase project (see README). Seed first: npm run db:seed
const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
test.skip(!configured, "Supabase env vars not set");

const inDays = (n: number) => new Date(Date.now() + n * 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

test("buyer places an order end to end on a 360px phone", async ({ page }) => {
  await page.goto("/order?ref=DIVYA");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByLabel("Referral code (optional)")).toHaveValue("DIVYA"); // pre-filled from ?ref=

  // Validation: empty submit shows errors and does not navigate
  await page.getByRole("button", { name: /place order/i }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(page).toHaveURL(/\/order\?ref=DIVYA$/);

  await page.getByLabel("Your name").fill("Playwright Buyer");
  await page.getByLabel("Your WhatsApp number").fill("98765 43210");
  await page.getByLabel("Office / company").fill("E2E Corp");
  await page.getByLabel("Colleague's name").fill("Test Colleague");
  await page.getByRole("button", { name: "Coffee", exact: true }).click();
  await page.getByRole("button", { name: "Books", exact: true }).click();
  await page.getByLabel(/funny or sweet/i).fill("Steals the last biscuit");
  await page.getByRole("radio", { name: /Special|₹349/ }).first().click();
  await page.getByLabel("Deliver by").fill(inDays(3));
  await page.getByLabel("Delivery address").fill("1 Test Street, Bengaluru");
  await page.getByRole("button", { name: /place order/i }).click();

  // Confirmation: advance amount, UPI QR + deep link, WhatsApp handoff
  await page.waitForURL(/\/order\/done\/[a-f0-9]{64}/);
  await expect(page.getByRole("heading", { name: /Order SS-\d+ placed/ })).toBeVisible();
  await expect(page.getByAltText(/UPI QR code/)).toBeVisible();
  const wa = page.getByRole("link", { name: /Send order on WhatsApp/ });
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/91\d{10}\?text=/);
  expect(decodeURIComponent((await wa.getAttribute("href"))!)).toContain("Test Colleague");

  // Private status link works and shows only progress
  await page.getByRole("link", { name: "Track this order" }).click();
  await expect(page.getByText(/Order received/)).toBeVisible();
  await expect(page.getByText("Playwright Buyer")).toHaveCount(0); // no buyer data on the public status page
});

test("honeypot-filled submissions are rejected", async ({ page }) => {
  await page.goto("/order");
  await page.evaluate(() => {
    const el = document.querySelector<HTMLInputElement>('input[name="website"]')!;
    el.value = "http://spam.example";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.getByRole("button", { name: /place order/i }).click();
  await expect(page).toHaveURL(/\/order$/);
});

test("unknown status token is a 404", async ({ page }) => {
  const res = await page.goto("/status/" + "0".repeat(64));
  expect(res?.status()).toBe(404);
});
