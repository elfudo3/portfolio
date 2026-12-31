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
        page.getByRole("region", { name: tapes[id].role, exact: true }),
      ).toBeVisible();
      await expect(page.locator(".art img:visible")).toBeInViewport();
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

test("profile first, team projects, leadership and full stack on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
    "Jakub Zeman",
  );
  await expect(page.locator("#about")).toBeInViewport();
  await expect(page.locator("#about")).toContainText(
    "Incoming Tech Intern at Fidelity Investments",
  );
  await expect(page.locator("#software .project-title")).toHaveText([
    "Wabbit.social",
    "Póca",
    "Terminal Trainer",
    "HaemoFood",
    "BashBook",
  ]);
  await expect(page.locator(".project")).toHaveCount(10);
  const menu = page.getByRole("button", { name: "Portfolio menu" });
  await menu.click();
  await page.locator("#sections a[href='#education']").click();
  await expect(page.locator("#education")).toBeFocused();
  await expect(page.locator("#education")).toContainText("99%");
  await expect(page.locator("#leadership")).toContainText(
    "Computer Science Board",
  );
  await menu.click();
  await page.locator("#sections a[href='#stack']").click();
  await expect(page.locator("#stack")).toBeFocused();
  await expect(page.locator("#stack dl")).toContainText("RouterOS");
  await expect(page.locator("#stack dl img")).toHaveCount(28);
  await expect(page.locator(".reel")).toBeHidden();
});

test("original project logos remain visible in grid and mobile list views", async ({
  page,
}) => {
  await page.goto("/#software-work");
  for (const [width, layout] of [
    [1440, "Grid"],
    [320, "List"],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.getByRole("button", { name: layout + " view" }).click();
    for (const id of ["wabbit", "poca", "terminal-trainer", "haemofood"]) {
      const logo = page.locator(`#project-${id} .project-logo`);
      await logo.scrollIntoViewIfNeeded();
      await expect(logo).toBeVisible();
      await logo.evaluate((image: HTMLImageElement) => image.decode());
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
});

test("swipe, arrows and cyclic selection work without motion", async ({
  page,
}) => {
  await page.goto("/#software");
  const art = page.locator(".art:visible");
  const rect = (await art.boundingBox())!;
  const drag = async (fraction: number) => {
    const x = rect.x + rect.width * 0.65,
      y = rect.y + rect.height * 0.5;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - rect.width * fraction, y, { steps: 8 });
    await page.mouse.up();
  };
  await drag(0.02);
  await expect(page).toHaveURL(/#software$/);
  await drag(0.4);
  await expect(page).toHaveURL(/#network$/);
  await page.locator('[data-key="network"]').press("ArrowLeft");
  await expect(page).toHaveURL(/#software$/);
  await page.getByRole("button", { name: "Previous tape" }).click();
  await expect(page).toHaveURL(/#security$/);
  await page.getByRole("button", { name: "Next tape" }).click();
  await expect(page).toHaveURL(/#software$/);
});

test("animation preferences persist and all logos can pause", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#stack");
  await page.getByRole("button", { name: "Pause logo animation" }).click();
  await expect(page.locator(".reel")).not.toHaveClass(/running/);
  await page.getByRole("button", { name: "Play logo animation" }).click();
  await expect(page.locator(".reel")).toHaveClass(/running/);
  await page.getByRole("button", { name: "Motion", exact: true }).click();
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-motion", "off");
  await expect(page.locator(".terminal canvas")).toBeHidden();
  await expect(page.locator(".reel")).toBeHidden();
});

test("the selected theme follows the visitor from the tape to the profile", async ({
  page,
}) => {
  await page.goto("/");
  const accent = () =>
    page.locator(".eyebrow").evaluate((el) => getComputedStyle(el).color);
  expect(await accent()).toBe("rgb(121, 255, 209)");
  await page
    .getByRole("link", { name: "Software", exact: false })
    .first()
    .click();
  expect(await accent()).toBe("rgb(255, 174, 66)");
  await page.locator('[data-key="network"]').click();
  await page.locator("#about").scrollIntoViewIfNeeded();
  expect(await accent()).toBe("rgb(69, 217, 235)");
  await page.goBack();
  expect(await accent()).toBe("rgb(255, 174, 66)");
});

test("the profile presents a single work action", async ({ page }) => {
  await page.goto("/");
  const profile = page.locator("#about");
  await expect(profile.getByRole("link")).toHaveCount(1);
  await profile.getByRole("link", { name: "Explore my work" }).click();
  await expect(page.locator("#tapes")).toBeFocused();
});
