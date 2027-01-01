import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { disciplines, tapes } from "../src/disciplines";

test("tape links, keyboard selection, history and unknown URLs", async ({
  page,
}) => {
  await page.goto("/?view=text#unknown");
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

test("the tape has one selector and a responsive project layout", async ({
  page,
}) => {
  await page.goto("/?view=text#data");
  const selector = page.getByRole("navigation", { name: "Choose a tape" });
  await expect(selector.getByRole("link")).toHaveText([
    "Software",
    "Networks",
    "Data",
    "Security",
  ]);
  await expect(
    page.getByRole("button", {
      name: /Previous tape|Next tape|Grid view|List view/,
    }),
  ).toHaveCount(0);
  const entry = page.locator("summary:visible").first();
  await entry.press("Space");
  await expect(
    page.getByText("View on GitHub").filter({ visible: true }),
  ).toHaveAttribute("href", /exoplanet-habitability/);
  await entry.press("Enter");
  await page.getByRole("link", { name: "Back to top" }).click();
  await expect(page.locator("#portfolio")).toBeFocused();
  await expect(page).toHaveURL(/#data$/);
});

test("content and disclosures work without scripts", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/?view=text");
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
      await page.goto("/?view=text#" + id);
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

test("profile first, team projects, leadership and tape logos on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?view=text");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
    "Jakub Zeman",
  );
  await expect(page.locator("#about")).toBeInViewport();
  for (const name of ["University of Galway", "CompSoc"]) {
    const affiliation = page.locator("#about").getByText(name, { exact: true });
    await expect(affiliation.locator("img")).toBeVisible();
  }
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
  await page.locator("#sections a[href='#experience']").click();
  await expect(page.locator("#experience")).toBeFocused();
  await expect(page.locator("#education")).toContainText("First Class Honours");
  await expect(page.locator("#leadership")).toContainText(
    "Computer Science Board",
  );
  await menu.click();
  await page.getByRole("link", { name: "Links", exact: true }).click();
  await expect(page.locator("footer")).toBeFocused();
  await expect(page.getByText("Full technology directory")).toHaveCount(0);
  await expect(page.locator(".reel:visible")).toHaveCount(1);
});

test("original project logos remain visible in desktop and mobile views", async ({
  page,
}) => {
  await page.goto("/?view=text#software-work");
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });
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
  await page.goto("/?view=text#software");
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
  await page.locator('[data-key="software"]').press("ArrowLeft");
  await expect(page).toHaveURL(/#security$/);
  await page.locator('[data-key="security"]').press("ArrowRight");
  await expect(page).toHaveURL(/#software$/);
});

test("animation preferences persist and all logos can pause", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?view=text#software");
  await page.locator("#software .reel").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Pause logo animation" }).click();
  await expect(page.locator("#software .reel")).not.toHaveClass(/running/);
  await page.getByRole("button", { name: "Play logo animation" }).click();
  await expect(page.locator("#software .reel")).toHaveClass(/running/);
  await page.getByRole("button", { name: "Motion", exact: true }).click();
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-motion", "off");
  await expect(page.locator(".terminal canvas")).toBeHidden();
  await expect(page.locator(".reel:visible")).toHaveCount(1);
});

test("the selected theme follows the visitor from the tape to the profile", async ({
  page,
}) => {
  await page.goto("/?view=text");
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
  await page.goto("/?view=text");
  const profile = page.locator("#about");
  await expect(profile.getByRole("link")).toHaveCount(1);
  await profile.getByRole("link", { name: "Explore my work" }).click();
  await expect(page.locator("#tapes")).toBeFocused();
});

test("dragging from the introduction previews the next tape and can reverse", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?view=text#software");
  const area = page.locator("#software .hero");
  const r = (await area.boundingBox())!;
  const x = r.x + r.width * 0.45,
    y = r.y + r.height * 0.46;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - r.width * 0.33, y, { steps: 10 });
  await expect(page.locator("#network .copy")).toBeVisible();
  await expect(page).toHaveURL(/#software$/);
  await page.mouse.move(x + r.width * 0.31, y, { steps: 10 });
  await page.mouse.up();
  await expect(page).toHaveURL(/#security$/);
  await expect(page.locator("#security .work")).toBeVisible();
});

test("the name cycles every three seconds without moving the introduction", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?view=text");
  await page.evaluate(() => document.fonts.ready);
  const name = page.getByRole("heading", { level: 1, name: "Jakub Zeman" });
  const intro = page.locator("#about p");
  const top = (await intro.boundingBox())!.y;
  await expect(name).toHaveText("elfudo", { timeout: 5500 });
  await expect(name).toHaveAccessibleName("Jakub Zeman");
  expect((await intro.boundingBox())!.y).toBeCloseTo(top, 0);
  await expect(name).toHaveText("Jakub Zeman", { timeout: 4200 });
  await expect(name).toHaveText("elfudo", { timeout: 4200 });
  await page.getByRole("button", { name: "Motion", exact: true }).click();
  await expect(name).toHaveText("Jakub Zeman");
});

test("each tape displays a different logo-only technology strip", async ({
  page,
}) => {
  await page.goto("/?view=text#software");
  for (const [name, logo] of [
    ["Software", "Java"],
    ["Networks", "RouterOS"],
    ["Data", "PyTorch"],
    ["Security", "Linux"],
  ]) {
    await page.getByRole("link", { name, exact: true }).click();
    const strip = page.getByRole("region", { name: "Technology used" });
    await expect(strip).toHaveText("");
    await expect(
      strip.getByRole("img", { name: logo, exact: true }),
    ).toBeVisible();
  }
});

test("projects with and without screenshots animate open and closed", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?view=text#software-work");
  for (const name of ["Wabbit.social", "Terminal Trainer"]) {
    const card = page.getByRole("article").filter({ hasText: name }).first();
    const control = card.locator("summary");
    await control.press("Enter");
    await expect(card.locator(".notes p").first()).toBeVisible();
    await expect
      .poll(
        () =>
          card.evaluate((el) =>
            el
              .getAnimations({ subtree: true })
              .some((a) =>
                (a.effect as KeyframeEffect)
                  .getKeyframes()
                  .some((k) => k.height !== undefined),
              ),
          ),
        { timeout: 800 },
      )
      .toBeTruthy();
    await control.press("Space");
    await expect(card.locator(".notes")).toBeHidden();
  }
});

test("the notebook pairs each experience with its logo and readable heading", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/#experience");
  for (const name of [
    "Fidelity Investments",
    "Virtual Metabolic Human",
    "CompSoc",
    "Harvey Norman",
    "University of Galway",
  ]) {
    const heading = page.getByRole("heading", { name, exact: true });
    const logo = heading.locator("img").first();
    await expect(logo).toBeVisible();
    await logo.scrollIntoViewIfNeeded();
    await logo.evaluate((image: HTMLImageElement) => image.decode());
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("education and leadership prioritise the essentials on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?view=text#education");
  const chapter = page.locator("#education");
  for (const name of ["University of Galway", "CompSoc"]) {
    const heading = page.getByRole("heading", { name, exact: true });
    await expect(heading.locator("img")).toBeVisible();
  }
  await expect(chapter.locator("details")).toHaveCount(0);
  await expect(
    chapter.getByText("Class representative", { exact: true }),
  ).toBeVisible();
});

test("a tall viewport keeps the profile mint until tape selection", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 1800 });
  await page.goto("/?view=text");
  await expect(page.locator("#software .hero")).toBeInViewport();
  await expect(page.locator(".eyebrow")).toHaveCSS(
    "color",
    "rgb(121, 255, 209)",
  );
  await page.getByRole("link", { name: "Data", exact: true }).click();
  await expect(page.locator(".eyebrow")).toHaveCSS(
    "color",
    "rgb(180, 154, 255)",
  );
});
test("workstation keyboard search points to the cassette before it opens a project and Escape returns to the desk", async ({
  page,
}) => {
  await page.goto("/");
  const input = page.getByRole("searchbox");
  await input.fill("linux");
  await input.press("Enter");
  await input.press("ArrowDown");
  await expect(
    page.getByRole("button", { name: /Terminal Trainer/ }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#studio")).toHaveAttribute(
    "data-tape",
    "software",
    { timeout: 1200 },
  );
  await expect(page.locator("#project-terminal-trainer")).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(
    page.locator("#project-terminal-trainer details"),
  ).toHaveAttribute("open", "");
  await page.keyboard.press("Escape");
  await expect(input).toBeVisible();
});
test("desktop controls follow the left rack and the notebook lying beside the mouse", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("#studio")).toHaveAttribute("data-ready", "true");
  // Exercise physical points on the rendered objects, independent of DOM bounds.
  await page.mouse.click(135, 335);
  await expect(page.locator("#software")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("link", { name: "My background" })).toBeVisible();
  await page.mouse.click(1130, 605);
  await expect(page.locator("#studio")).toBeVisible();
  await page.mouse.click(1130, 680);
  await expect(page.locator("#education")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("link", { name: "Contact", exact: true }),
  ).toBeVisible();
  await page.mouse.click(1130, 765);
  await expect(page).toHaveURL(/#links$/);
});
test("the contact card offers the full email address on a small screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/#links");
  const email = page.getByRole("link", { name: "ja.za1999@outlook.com" });
  await expect(email).toHaveAttribute("href", "mailto:ja.za1999@outlook.com");
  await expect(email).toBeInViewport({ ratio: 1 });
  const address = (await email.boundingBox())!;
  const social = (await page
    .getByRole("link", { name: "LinkedIn" })
    .boundingBox())!;
  expect(address.y).toBeGreaterThanOrEqual(social.y + social.height);
  expect(address.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("desk resizes to touch targets, opens notebook and contact, and supports history", async ({
  page,
  browserName,
}) => {
  await page.goto("/");
  const studio = page.locator("#studio");
  await expect(studio).toBeVisible();
  if (browserName === "chromium")
    await expect(studio).toHaveAttribute("data-ready", "true");
  for (const width of [390, 320, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(page.getByRole("searchbox")).toBeInViewport();
    await expect(page.locator('[data-object="software"]')).toBeInViewport();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await page.locator('[data-object="experience"]').click();
  await expect(page.locator("#education")).toBeVisible();
  await page.locator("#eject").click();
  await page.locator('[data-object="links"]').click();
  await expect(page.getByRole("link", { name: "LinkedIn" })).toBeVisible();
  await page.goBack();
  await expect(studio).toBeVisible();
});
test("self-hosting searches lead to the live home server and its planned deployment", async ({
  page,
}) => {
  await page.goto("/");
  const search = page.getByRole("searchbox");
  for (const term of [
    "self-hosting",
    "Ubuntu",
    "Docker Compose",
    "Jellyfin",
    "Homepage",
    "SSH",
    "Tailscale",
  ]) {
    await search.fill(term);
    await search.press("Enter");
    await expect(
      page.getByRole("button", { name: "Home Server & Self-Hosting" }),
    ).toBeVisible();
  }
  await page
    .getByRole("button", { name: "Home Server & Self-Hosting" })
    .click();
  await page.getByRole("link", { name: /Networks/ }).click();
  await expect(page).toHaveURL(/#project-home$/);
  const project = page.locator("#project-home details[open]");
  await expect(project).toContainText("ThinkPad");
  await expect(project).toContainText("Planned deployment");
});
test("terminal autocompletes, recalls history and treats markup as text", async ({
  page,
}) => {
  await page.goto("/");
  const field = page.getByRole("searchbox");
  await field.fill("wh");
  await field.press("Tab");
  await expect(field).toHaveValue("whoami");
  await field.press("Enter");
  await expect(page.locator("#feedback")).toContainText("Fidelity");
  await field.press("ArrowUp");
  await expect(field).toHaveValue("whoami");
  await field.fill("<img src=x onerror=alert()>");
  await field.press("Enter");
  await expect(page.locator("#feedback")).toContainText("No match");
  await expect(page.locator("#studio img")).toHaveCount(0);
  await field.fill("poca");
  await field.press("Enter");
  await expect(page.locator('[data-object="software"]')).toBeFocused();
  await page.locator('[data-object="software"]').click();
  await expect(page.locator("#project-poca details")).toHaveAttribute(
    "open",
    "",
  );
  await page.reload();
  await expect(page.locator("#project-poca details")).toBeVisible();
});
test("desk works without the model and text view skips the 3D download", async ({
  page,
}) => {
  let requested = false;
  await page.route("**/*.glb", (r) => {
    requested = true;
    return r.abort();
  });
  await page.goto("/?view=text");
  await expect(page.locator("#about")).toBeVisible();
  expect(requested).toBe(false);
  await page.getByRole("link", { name: "Desk view" }).click();
  await expect(page.locator("#studio")).toBeVisible();
  await expect(page.getByRole("link", { name: "Text view" })).toHaveCount(0);
  await page.locator('[data-object="data"]').click();
  await expect(page.locator("#data")).toBeVisible();
});
test("workstation has accessible controls", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium");
  await page.goto("/");
  await expect(page.locator("#studio")).toHaveAttribute("data-ready", "true");
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
});
test("loading a cassette can be cancelled and the next tape wins", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("#studio")).toHaveAttribute("data-ready", "true");
  await page.keyboard.press("Escape");
  await page.locator('[data-object="software"]').click();
  await page.keyboard.press("Escape");
  await page.locator('[data-object="security"]').click();
  await expect(page.locator("#security")).toBeVisible();
  await expect(page).toHaveURL(/#security$/);
  await page.locator("#eject").click();
  await expect(page.locator('[data-object="security"]')).toBeFocused();
});
test("the server policy permits model textures and Memoji playback", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium");
  const { readFileSync } = await import("node:fs");
  const policy = readFileSync("infra/Caddyfile", "utf8").match(
    /Content-Security-Policy "([^"]+)"/,
  )![1];
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy|Couldn't load texture/.test(m.text()))
      violations.push(m.text());
  });
  await page.route("/", async (r) => {
    const response = await r.fetch();
    await r.fulfill({
      response,
      headers: { ...response.headers(), "content-security-policy": policy },
    });
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const clip = page.waitForResponse(
    (r) => r.url().endsWith("idle.mp4") && r.ok(),
    { timeout: 10000 },
  );
  await page.goto("/");
  await expect(page.locator("#studio")).toHaveAttribute("data-ready", "true");
  await clip;
  expect(violations).toEqual([]);
});
test("the playback row keeps Eject reachable while reading a linked project", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/#project-terminal-trainer");
  const bar = page.getByRole("navigation", { name: "Desk controls" });
  const eject = bar.getByRole("link", {
    name: "Eject tape and return to desk",
  });
  await expect(eject).toBeInViewport({ ratio: 1 });
  await expect(bar).toContainText("SYS-01");
  await expect(
    page.getByText("Now playing", { exact: true }).filter({ visible: true }),
  ).toHaveCount(1);
  const summary = page.locator("#project-terminal-trainer summary");
  await expect(summary).toBeFocused();
  const bounds = (await bar.boundingBox())!;
  expect((await summary.boundingBox())!.y).toBeGreaterThanOrEqual(
    bounds.y + bounds.height,
  );
  expect((await eject.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(eject).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await eject.press("Enter");
  await expect(page.getByRole("link", { name: /Software/ })).toBeFocused();
});
test("only the cassette deck switches disciplines in the workstation", async ({
  page,
}) => {
  await page.goto("/#software");
  await expect(
    page.getByRole("navigation", { name: "Choose a tape" }),
  ).toBeHidden({ timeout: 1500 });
  await expect(page.getByText("Technical tapes", { exact: true })).toBeHidden();
  await expect(page.locator(".drag-hint:visible")).toHaveCount(0);
  const r = (await page.locator("#software .hero").boundingBox())!;
  await page.mouse.move(r.x + r.width * 0.8, r.y + 80);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width * 0.2, r.y + 80, { steps: 5 });
  await page.mouse.up();
  await expect(page).toHaveURL(/#software$/);
});
test("an exact name lights a tape and choosing a different one clears the suggestion", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.type("wabbit");
  await page.keyboard.press("Enter");
  await expect(page.locator("#studio")).toHaveAttribute(
    "data-tape",
    "software",
    { timeout: 1400 },
  );
  await expect(page).toHaveURL(/\/$/);
  await page.locator('[data-object="data"]').click();
  await expect(page.locator("#data")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#studio")).not.toHaveAttribute(
    "data-tape",
    "software",
  );
  await page.locator('[data-object="software"]').click();
  await expect(page.locator("#project-wabbit details")).not.toHaveAttribute(
    "open",
    "",
  );
});
test("first keystroke interrupts the intro and it stays skipped on reload", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("#studio")).toHaveAttribute(
    "data-sequence",
    "intro",
  );
  await expect(page.getByRole("button", { name: /^Sound/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Motion on" })).toBeVisible();
  await page.keyboard.type("linux");
  await expect(page.getByRole("searchbox")).toHaveValue("linux");
  await page.reload();
  await expect(page.locator("#studio")).toHaveAttribute("data-ready", "true");
  await expect(page.locator("#studio")).not.toHaveAttribute(
    "data-sequence",
    "intro",
  );
});
test("mobile CRT accepts direct typing and returns to a touch-size tape rack", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#studio")).toHaveAttribute("data-ready", "true");
  const glass = page.getByRole("button", { name: "Focus terminal" });
  await expect
    .poll(async () => (await glass.boundingBox())!.y, { timeout: 1500 })
    .toBeLessThan(400);
  await glass.click();
  const field = page.getByRole("searchbox");
  await expect(field).toBeFocused();
  await field.fill("Linux");
  await field.press("Enter");
  await expect(page.getByRole("button", { name: /BashBook/ })).toBeInViewport();
  await page.getByRole("button", { name: /BashBook/ }).click();
  const tape = page.locator('[data-object="software"]');
  await expect(tape).toBeFocused();
  expect((await tape.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await tape.click();
  await expect(page.locator("#project-bashbook details")).toHaveAttribute(
    "open",
    "",
  );
});
test("CRT shows a bare prompt and preserves mid-line edits", async ({
  page,
}) => {
  await page.goto("/");
  const screen = page.getByRole("button", { name: "Focus terminal" });
  await screen.hover();
  await expect(screen).toHaveCSS("outline-style", "none", { timeout: 1200 });
  await screen.click();
  const field = page.getByRole("searchbox");
  await expect(field).toHaveCSS("border-bottom-width", "0px");
  await expect(field).not.toHaveAttribute("placeholder", /.+/);
  await field.fill("linx");
  await field.press("ArrowLeft");
  await field.press("u");
  await expect(field).toHaveValue("linux");
  await field.press("Enter");
  await expect(page.getByRole("button", { name: /BashBook/ })).toBeVisible();
});
test("dragging to the player loads the indicated project, dropping elsewhere cancels", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("#studio")).toHaveAttribute("data-ready", "true");
  const tape = page.locator('[data-object="software"]');
  const start = async () => {
    await tape.hover();
    const r = (await tape.boundingBox())!;
    await page.mouse.down();
    await page.mouse.move(r.x + r.width / 2 + 12, r.y + r.height / 2 + 18, {
      steps: 4,
    });
  };
  await start();
  await expect(page.locator(".tray-guide")).toBeVisible();
  await page.mouse.move(800, 490);
  await page.mouse.up();
  await expect(page.locator("#studio")).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.keyboard.type("wabbit");
  await page.keyboard.press("Enter");
  await expect(tape).toBeFocused();
  await start();
  const player = page.locator(".tray-guide");
  await expect(player).toBeVisible({ timeout: 1500 });
  const rect = (await player.boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2, {
    steps: 12,
  });
  await page.mouse.up();
  await expect(page.locator("#project-wabbit details[open]")).toBeVisible();
});
