import { expect, test } from "@playwright/test";

test("theme toggle on landing page in desktop chrome", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const toggleBtn = page.getByRole("button", { name: /switch to dark theme/i });
  await expect(toggleBtn).toBeVisible();
  await toggleBtn.click();

  const html = page.locator("html");
  expect(await html.getAttribute("class")).toContain("dark");
});
