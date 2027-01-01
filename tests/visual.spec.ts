import { test, expect } from "@playwright/test";
import { disciplines } from "../src/disciplines";

test("a lifted tape shows its face above the open player", async ({ page }) => {
  test.skip(
    process.platform !== "darwin",
    "Baselines recorded on macOS Chromium",
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("#studio")).toHaveAttribute("data-ready", "true");
  await page.getByRole("link", { name: /Software/ }).hover();
  await page.mouse.down();
  await page.mouse.move(308, 428, { steps: 4 });
  await expect(page.locator(".tray-guide")).toBeVisible();
  await expect(page).toHaveScreenshot("lifted-tape.png", {
    clip: { x: 25, y: 180, width: 465, height: 650 },
    maxDiffPixelRatio: 0.005,
  });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.locator(".tray-guide")).toBeHidden();
});
for (const width of [390, 1440])
  for (const id of disciplines) {
    test(id + " at " + width, async ({ page, browserName }) => {
      test.skip(
        browserName !== "chromium" || process.platform !== "darwin",
        "Baselines recorded on macOS Chromium",
      );
      await page.setViewportSize({ width, height: 960 });
      await page.goto("/#" + id);
      await expect(page.locator(".key[aria-current]")).toHaveAttribute(
        "href",
        "#" + id,
      );
      await page.locator("img:visible").evaluateAll((images) =>
        Promise.all(
          images.map((img) => {
            const el = img as HTMLImageElement;
            el.loading = "eager";
            return el.decode();
          }),
        ),
      );
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(id + "-" + width + ".png", {
        fullPage: true,
        maxDiffPixelRatio: 0.005,
      });
    });
  }
for (const width of [390, 1440]) {
  test("workstation at " + width, async ({ page }) => {
    test.skip(
      process.platform !== "darwin",
      "Baselines recorded on macOS Chromium",
    );
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto("/");
    await expect(page.locator("#studio")).toHaveAttribute("data-ready", "true");
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot("desk-" + width + ".png", {
      maxDiffPixelRatio: width === 390 ? 0.002 : 0.012,
    });
  });
}
