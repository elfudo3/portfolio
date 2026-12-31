import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { disciplines, tapes } from "../src/disciplines";

test("tape links, keyboard selection, history and unknown URLs", async ({
  page,
}) => {
  await page.goto("/#unknown");
  const current = page.locator("nav [aria-current]");
  await expect(current).toHaveAttribute("href", "#software");
  await page.locator('[data-key="network"]').press("Enter");
  await expect(current).toHaveAttribute("href", "#network");
  await page.locator('[data-key="security"]').click();
  await expect(page.locator(".count:visible")).toHaveText([
    "02 challenges authored",
    "01 challenge authored",
  ]);
  await page.goBack();
  await expect(current).toHaveAttribute("href", "#network");
  await page.goForward();
  await expect(current).toHaveAttribute("href", "#security");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(current).toHaveAttribute("href", "#security");
});

test("in-page links, details and layout stay on the selected tape", async ({
  page,
}) => {
  await page.goto("/#data");
  await page
    .getByText("Explore projects", { exact: true })
    .filter({ visible: true })
    .click();
  await expect(page.locator("#data-work")).toBeFocused();
  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-layout", "list");
  const entry = page.locator("summary:visible").first();
  await entry.press("Space");
  await expect(
    page.getByText("View on GitHub").filter({ visible: true }),
  ).toHaveAttribute("href", /exoplanet-habitability/);
  await page.getByRole("button", { name: "Grid view" }).click();
  await expect(page.locator("details[open]")).toHaveCount(1);
  await entry.press("Enter");
  await expect(page.locator("details[open]")).toHaveCount(0);
  await page.locator(".about-link:visible").click();
  await expect(page.locator("#about")).toBeFocused();
  await expect(page).toHaveURL(/#data$/);
});

test("content and disclosures work without scripts", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/");
  await expect(page.locator(".tape:visible")).toHaveCount(4);
  await page.locator('[data-key="security"]').click();
  await page.locator("#security summary").first().click();
  await expect(page.locator("#security details[open]")).toHaveCount(1);
  await page.close();
});

for (const id of disciplines) {
  test(
    id + " loads, fits and passes automated accessibility checks",
    async ({ page, browserName }) => {
      await page.goto("/#" + id);
      await expect(
        page.getByRole("heading", { level: 1 }),
      ).toHaveAccessibleName("elfudo the " + tapes[id].role);
      await expect(page.locator(".art img:visible")).toHaveJSProperty(
        "complete",
        true,
      );
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(width);
      }
      for (const summary of await page.locator("summary:visible").all())
        await summary.click();
      await page.locator("img:visible").evaluateAll((images) =>
        Promise.all(
          images.map((img) => {
            const el = img as HTMLImageElement;
            el.loading = "eager";
            return el.decode();
          }),
        ),
      );
      if (browserName === "chromium") {
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(
          results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        ).toEqual([]);
      }
    },
  );
}
