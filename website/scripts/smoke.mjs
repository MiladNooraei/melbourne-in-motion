import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const base = "http://127.0.0.1:4173/melbourne-in-motion/";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--enable-webgl",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
const checks = [],
  errors = [],
  external = [],
  requests = [];
const assert = (condition, label) => {
  if (!condition) throw Error(label);
  checks.push(label);
};
await mkdir("test-results", { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("request", (r) => {
    requests.push(r.url());
    if (
      !r.url().startsWith("http://127.0.0.1:4173") &&
      !r.url().startsWith("data:") &&
      !r.url().startsWith("blob:")
    )
      external.push(r.url());
  });
  await page.goto(base);
  await page.locator("#intro-heading").waitFor();
  assert(
    (await page.title()).includes("Melbourne in Motion"),
    "Production page loads at repository base",
  );
  assert(
    !requests.some((u) => /Plot3D-/.test(u)),
    "3D engine not loaded initially",
  );
  assert(
    !requests.some((u) => /anomalies-202[56]\./.test(u)),
    "Anomaly detail not loaded initially",
  );
  await page.screenshot({ path: "test-results/desktop-intro.png" });
  await page.locator("#pulse").scrollIntoViewIfNeeded();
  await page.locator("#V02").waitFor();
  await page
    .locator("#V01")
    .getByRole("button", { name: "Weekends", exact: true })
    .click();
  assert(
    (await page.locator("#V01 figcaption").textContent())
      .toLowerCase()
      .includes("weekend"),
    "Clock day filter updates caption",
  );
  await page
    .locator("#V01 button")
    .filter({ hasText: "Linear alternative" })
    .click();
  assert(
    (await page.locator("#V01 svg circle").count()) > 0,
    "Clock linear alternative renders actual profile",
  );
  await page.locator("#V02 select").first().selectOption("9");
  assert(
    (await page.locator("#V02 figcaption").textContent()).includes(
      "one of 26 qualifying locations",
    ),
    "Weekly location selection updates denominator",
  );
  await page.locator("#V02").scrollIntoViewIfNeeded();
  await page
    .locator("#V02 button")
    .filter({ hasText: /Explore in 3D|3D landscape|3D activity map/ })
    .click();
  await page.locator("#V02 canvas").first().waitFor({ timeout: 30000 });
  assert(
    (await page.locator("#V02 .plot3d .gl-container canvas").count()) > 0,
    "Weekly stepped 3D WebGL scene rendered",
  );
  await page
    .locator("#V02 button")
    .filter({ hasText: "Reverse angle" })
    .click();
  await page.screenshot({ path: "test-results/desktop-weekly-3d.png" });
  await page
    .locator("#V02 button")
    .filter({ hasText: /2D view|2D heatmap|2D map/ })
    .click();
  await page.locator("#city").scrollIntoViewIfNeeded();
  await page.locator("#V03").waitFor();
  const slider = page.locator("#V03 input[type=range]");
  await slider.fill("12");
  assert(
    (await page.locator("#V03 .places-insight-scope").textContent()).includes(
      "12 PM",
    ),
    "Linked geography hour filter updates caption",
  );
  await page.locator("#V03").scrollIntoViewIfNeeded();
  await page
    .locator("#V03 button")
    .filter({ hasText: /Explore in 3D|3D landscape|3D activity map/ })
    .click();
  await page.locator("#V03 canvas").first().waitFor({ timeout: 30000 });
  assert(
    (await page.locator(".plot3d, .places-plot3d").count()) === 1,
    "Only one WebGL scene mounted",
  );
  await page.screenshot({ path: "test-results/desktop-geography-3d.png" });
  await page
    .locator("#V03 button")
    .filter({ hasText: /2D view|2D heatmap|2D map/ })
    .click();
  await page.locator("#plateau").scrollIntoViewIfNeeded();
  await page.locator("#V05").waitFor();
  await page.locator("#V04 select").first().selectOption("modern");
  assert(
    await page.getByLabel("Observation completeness").isDisabled(),
    "Modern source locks unsupported sensitivity thresholds",
  );
  assert(
    (await page.locator("#V05 figcaption").textContent()).includes(
      "14 fixed locations",
    ),
    "Modern source updates effect cohort",
  );
  await page.locator("#V04 select").first().selectOption("six-year");
  await page.locator("#V04 .history-advanced summary").click();
  await page.getByLabel("Observation completeness").selectOption("1/0.95");
  assert(
    (await page.locator("#V04 figcaption").textContent()).includes(
      "4-location",
    ),
    "Historical sensitivity displays actual cohort size",
  );
  await page.screenshot({ path: "test-results/desktop-history.png" });
  await page.locator("#rhythms").scrollIntoViewIfNeeded();
  await page.locator("#V07").waitFor();
  await page
    .locator("#V06")
    .getByRole("button", { name: "Through the years", exact: true })
    .click();
  assert(
    (await page.locator("#V06 figcaption").textContent()).includes(
      "ten-location",
    ),
    "Location historical comparison uses approved cohort",
  );
  await page.locator("#night").scrollIntoViewIfNeeded();
  await page.locator("#V09").waitFor();
  await page
    .locator("#V08")
    .getByRole("button", { name: "10 PM – 4 AM", exact: true })
    .click();
  assert(
    (await page.locator("#V08 figcaption").textContent()).includes("22–04"),
    "Night window control updates definition",
  );
  await page.locator("#commercial").scrollIntoViewIfNeeded();
  await page.locator("#V12").waitFor();
  await page.locator("#V10 .commercial-advanced>summary").click();
  await page
    .locator("#V10")
    .getByLabel("Spatial block size", { exact: true })
    .selectOption("1000");
  await page.locator("#V10 .commercial-advanced>summary").click();
  assert(
    (await page.locator("#V10 .notice").textContent()).includes("withheld"),
    "Insufficient spatial blocks visibly withhold CI",
  );
  await page
    .locator("#V11")
    .getByRole("button", { name: "Detailed industries", exact: true })
    .click();
  await page.locator("#V11 .commercial-mix-bars.detail").waitFor();
  assert(
    await page
      .locator("#V11")
      .getByLabel("V11 CLUE area", { exact: true })
      .isDisabled(),
    "Industry-code detail locks citywide scope",
  );
  await page.locator("#extraordinary").scrollIntoViewIfNeeded();
  await page.locator("#V13 .calendar").waitFor();
  assert(
    (await page.locator("#V13 .readout").first().textContent()).includes(
      "23 / 26",
    ),
    "Full year shard reproduces selected unusual-day concurrence",
  );
  await page.locator("#V13 .anomaly-advanced>summary").click();
  await page
    .locator("#V13")
    .getByLabel("Screening threshold", { exact: true })
    .selectOption("5");
  await page.locator("#V13 .anomaly-advanced>summary").click();
  assert(
    (await page
      .locator("#V13 [data-active-threshold]")
      .getAttribute("data-active-threshold")) === "5",
    "Candidate threshold uses full loaded score shard",
  );
  await page.locator("#methods").scrollIntoViewIfNeeded();
  await page.locator("#V14 .coverage-month-grid").waitFor();
  assert(
    (await page.locator("figure[id^=V]").count()) === 14,
    "All fourteen standalone visualizations mounted",
  );
  await page.locator("#V14 select").first().selectOption("2021");
  await page.locator("#V14 .coverage-month-grid").waitFor();
  assert(
    (await page.locator("#V14 figcaption").textContent()).includes("2021"),
    "Coverage year changes independently",
  );
  await page.locator("#V14 .figure-tools>details:first-child>summary").click();
  assert(
    await page.locator("#V14 table").isVisible(),
    "Semantic table alternative opens",
  );
  await page.locator("#V14 .figure-tools>details:first-child>summary").click();
  await page.screenshot({ path: "test-results/desktop-methods.png" });
  assert(
    external.length === 0,
    "No external runtime data, map, font or CDN requests",
  );
  assert(errors.length === 0, "Desktop console and page errors absent");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "#intro");
  await page.locator("#intro-heading").waitFor();
  await page.screenshot({ path: "test-results/mobile-intro.png" });
  for (const id of [
    "pulse",
    "city",
    "plateau",
    "rhythms",
    "night",
    "commercial",
    "extraordinary",
    "methods",
  ]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await page.locator(`#${id} figure`).first().waitFor();
    await page.waitForTimeout(150);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      `Mobile ${id}: no page-wide horizontal overflow`,
    );
  }
  await page.locator("#pulse").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/mobile-pulse.png" });
  assert(
    (await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    )) === "auto",
    "Reduced-motion preference disables smooth scroll",
  );
  await page.keyboard.press("Tab");
  assert(
    await page.evaluate(() => document.activeElement !== document.body),
    "Keyboard focus reaches native interactive controls",
  );
  assert(errors.length === 0, "Mobile console and page errors absent");
  // A fresh context forces asset failure; retry must recover without a reload.
  const fault = await browser.newPage();
  let block = true;
  await fault.route("**/bootstrap.*.json", (route) =>
    block
      ? route.fulfill({ status: 503, body: "temporarily unavailable" })
      : route.continue(),
  );
  await fault.goto(base + "#pulse");
  await fault.getByRole("button", { name: "Retry data" }).first().waitFor();
  assert(
    (await fault.getByRole("alert").count()) > 0,
    "Data acquisition error is visible",
  );
  block = false;
  await fault.getByRole("button", { name: "Retry data" }).first().click();
  await fault.locator("#V01 svg").waitFor();
  checks.push("Retry recovers a failed data asset");
  await fault.close();
  const fallbackContext = await browser.newContext({ reducedMotion: "reduce" });
  await fallbackContext.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (String(type).includes("webgl")) return null;
      return original.call(this, type, ...args);
    };
  });
  const fallback = await fallbackContext.newPage();
  await fallback.goto(base + "#pulse");
  await fallback.locator("#V02").waitFor();
  await fallback.locator("#V02").scrollIntoViewIfNeeded();
  await fallback
    .locator("#V02 button")
    .filter({ hasText: /Explore in 3D|3D landscape|3D activity map/ })
    .click();
  await fallback
    .getByText(
      "3D is unavailable on this device. Explore the same profile in 2D or the data table.",
      { exact: true },
    )
    .waitFor();
  assert(
    (await fallback.locator("#V02 svg").count()) > 0,
    "Unavailable WebGL automatically returns to the equivalent 2D view",
  );
  await fallbackContext.close();
  const directContext = await browser.newContext({
    reducedMotion: "no-preference",
  });
  const direct = await directContext.newPage();
  await direct.goto(base + "#commercial");
  await direct.locator("#V10").waitFor();
  assert(
    await direct
      .locator('.nav a[aria-current="location"]')
      .textContent()
      .then((t) => t.includes("Context")),
    "Direct chapter anchor activates its navigation entry",
  );
  await direct.goto(base + "#pulse");
  await direct.locator("#V01 svg").waitFor();
  const play = direct.locator("#V01 .v01-actions button").nth(1);
  await play.click();
  await direct.waitForTimeout(1250);
  assert(
    (await direct.locator("#V01 .v01-selected-hour").textContent()).includes(
      "5 AM",
    ),
    "Explicit playback advances between real hourly observations",
  );
  await direct.locator("#city").scrollIntoViewIfNeeded();
  await direct.waitForTimeout(200);
  assert(
    (await play.textContent()).includes("Watch the city wake up"),
    "Playback stops when its chart leaves the viewport",
  );
  await directContext.close();
  await writeFile(
    "test-results/smoke.json",
    JSON.stringify(
      {
        status: "passed",
        checks,
        check_count: checks.length,
        errors,
        external_requests: external,
        browser: await browser.version(),
        viewports: ["1440×1000", "390×844"],
        note: "Local production build only; no deployed-site or assistive-technology audit.",
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    `PASS ${checks.length} browser smoke checks; screenshots in website/test-results`,
  );
} catch (e) {
  await writeFile(
    "test-results/smoke.json",
    JSON.stringify(
      {
        status: "failed",
        checks,
        errors,
        external_requests: external,
        failure: String(e),
      },
      null,
      2,
    ),
  );
  throw e;
} finally {
  await browser.close();
}
