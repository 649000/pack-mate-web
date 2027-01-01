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

test("theme toggle on live site", async ({ page }) => {
  const consoleLogs: string[] = [];
  page.on("console", (msg) => consoleLogs.push(`[${msg.type()}] ${msg.text()}`));
  page.on("pageerror", (err) => consoleLogs.push(`[ERROR] ${err.toString()}`));

  await page.goto("https://pack-mate-37305.web.app/");
  await page.waitForLoadState("networkidle");

  console.log("Live initial html class:", await page.locator("html").getAttribute("class"));
  console.log(
    "Live initial localStorage:",
    await page.evaluate(() => localStorage.getItem("theme")),
  );

  const toggleBtn = page.getByRole("button", { name: /switch to dark theme/i });
  const isVisible = await toggleBtn.isVisible();
  console.log("Live toggle button visible?", isVisible);

  if (isVisible) {
    await toggleBtn.click();
    console.log("Live after click html class:", await page.locator("html").getAttribute("class"));
    console.log(
      "Live after click localStorage:",
      await page.evaluate(() => localStorage.getItem("theme")),
    );
    console.log(
      "Live body bg:",
      await page.evaluate(() => window.getComputedStyle(document.body).backgroundColor),
    );
  } else {
    const allButtons = await page.getByRole("button").all();
    for (const b of allButtons) {
      console.log("Button:", await b.getAttribute("aria-label"), await b.innerText());
    }
  }

  console.log("Live console logs:", consoleLogs);
});
