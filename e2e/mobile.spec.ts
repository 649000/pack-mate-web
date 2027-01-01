import { test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("mobile theme toggle", async ({ page }) => {
  await page.goto("https://pack-mate-37305.web.app/");
  await page.waitForLoadState("networkidle");

  await page.screenshot({ path: "screenshot-mobile-before.png" });

  const toggleBtn = page.getByRole("button", { name: /switch to dark theme/i });
  console.log("Mobile toggle button visible?", await toggleBtn.isVisible());
  if (await toggleBtn.isVisible()) {
    await toggleBtn.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: "screenshot-mobile-after.png" });
  }

  // Also open drawer
  const menuBtn = page.getByRole("button", { name: /open navigation/i });
  console.log("Menu button visible?", await menuBtn.isVisible());
  if (await menuBtn.isVisible()) {
    await menuBtn.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: "screenshot-mobile-drawer.png" });
  }
});
