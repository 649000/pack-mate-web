import { test } from "@playwright/test";

test("take screenshots of live site before and after dark click", async ({ page }) => {
  await page.goto("https://pack-mate-37305.web.app/");
  await page.waitForLoadState("networkidle");

  await page.screenshot({ path: "screenshot-live-before.png", fullPage: true });

  const toggleBtn = page.getByRole("button", { name: /switch to dark theme/i });
  await toggleBtn.click();
  await page.waitForTimeout(500);

  await page.screenshot({ path: "screenshot-live-after.png", fullPage: true });
});
