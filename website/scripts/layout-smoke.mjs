import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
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
const results = [],
  errors = [];
await mkdir("test-results/layout", { recursive: true });
async function inspect(page, id, state = "default") {
  const figure = page.locator("#" + id);
  await figure.evaluate((el) =>
    window.scrollTo({
      top:
        el.getBoundingClientRect().top +
        scrollY -
        document.querySelector(".nav").getBoundingClientRect().height -
        8,
      behavior: "instant",
    }),
  );
  await page.waitForTimeout(160);
  const result = await figure.evaluate((el) => {
    const box = el.getBoundingClientRect(),
      nav = document.querySelector(".nav").getBoundingClientRect(),
      stage = el.querySelector(".figure-stage").getBoundingClientRect(),
      rail =
        el.querySelector(".figure-rail") ??
        el.querySelector(".figure-controls"),
      visual = el.querySelector(".figure-visual");
    const problems = [];
    if (box.top < nav.bottom - 1 || box.bottom > innerHeight - 4)
      problems.push("figure outside available viewport");
    if (rail.scrollHeight > rail.clientHeight + 3)
      problems.push(
        `control rail overflow ${rail.scrollHeight}/${rail.clientHeight}`,
      );
    if (visual.scrollHeight > visual.clientHeight + 4)
      problems.push(
        `visual overflow ${visual.scrollHeight}/${visual.clientHeight}`,
      );
    if (document.documentElement.scrollWidth > innerWidth + 1)
      problems.push("page horizontal overflow");
    for (const frame of el.querySelectorAll(".chart-scroll,.plot3d")) {
      const b = frame.getBoundingClientRect();
      if (
        b.height > 1 &&
        (b.top < stage.top - 2 || b.bottom > stage.bottom + 2)
      )
        problems.push("plot outside stage");
      if (
        frame.scrollHeight > frame.clientHeight + 4 &&
        getComputedStyle(frame).overflowY === "auto"
      )
        problems.push("internal vertical scrollbar");
    }
    let smallestLabel = Infinity;
    for (const svg of el.querySelectorAll(".chart-scroll > svg")) {
      const r = svg.getBoundingClientRect(),
        v = svg.viewBox.baseVal,
        scale = Math.min(r.width / v.width, r.height / v.height);
      for (const t of svg.querySelectorAll("text"))
        smallestLabel = Math.min(
          smallestLabel,
          parseFloat(getComputedStyle(t).fontSize) * scale,
        );
    }
    if (smallestLabel < 8.5)
      problems.push(`labels too small: ${smallestLabel.toFixed(1)}px`);
    return {
      viewport: [innerWidth, innerHeight],
      height: Math.round(box.height),
      available_height: innerHeight - nav.height - 16,
      stage_height: Math.round(stage.height),
      smallest_svg_label_px: Number.isFinite(smallestLabel)
        ? +smallestLabel.toFixed(2)
        : null,
      problems,
    };
  });
  results.push({ id, state, ...result });
  if (state !== "default" || ["V01", "V04", "V13", "V14"].includes(id))
    await page.screenshot({
      path: `test-results/layout/${result.viewport.join("x")}-${id}-${state}.png`,
    });
}
try {
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ]) {
    const context = await browser.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
      }),
      page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto("http://127.0.0.1:4173/melbourne-in-motion/");
    await page.locator("#intro-heading").waitFor();
    for (const chapter of [
      "pulse",
      "city",
      "plateau",
      "rhythms",
      "night",
      "commercial",
      "extraordinary",
      "methods",
    ]) {
      await page.locator("#" + chapter).scrollIntoViewIfNeeded();
      await page
        .locator("#" + chapter + " figure")
        .first()
        .waitFor();
    }
    for (let n = 1; n <= 14; n++)
      await inspect(page, "V" + String(n).padStart(2, "0"));
    for (const id of ["V02", "V03"]) {
      await inspect(page, id, "2D");
      await page
        .locator("#" + id)
        .getByRole("button", {
          name: /Explore in 3D|3D landscape|3D activity map/,
        })
        .click();
      await page
        .locator("#" + id + " canvas")
        .first()
        .waitFor({ timeout: 30000 });
      await inspect(page, id, "3D");
      await page
        .locator("#" + id)
        .getByRole("button", { name: /2D view|2D heatmap|2D map/ })
        .click();
    }
    await page.locator("#V04 .history-advanced > summary").click();
    await page
      .locator("#V04")
      .getByRole("button", {
        name: "Show threshold sensitivity range",
        exact: true,
      })
      .click();
    await page.locator("#V04 .history-advanced > summary").click();
    await inspect(page, "V04", "sensitivity");
    await page.locator("#V04 select").first().selectOption("modern");
    await inspect(page, "V05", "fourteen-locations");
    await page
      .locator("#V06")
      .getByRole("button", { name: "Add location" })
      .click();
    await inspect(page, "V06", "three-locations");
    await inspect(page, "V07", "three-locations");
    await page
      .locator("#V11")
      .getByRole("button", { name: "Detailed industries", exact: true })
      .click();
    await page.locator("#V11 .commercial-mix-bars.detail").waitFor();
    await inspect(page, "V11", "individual-codes");
    await page
      .locator("#V13")
      .getByRole("button", { name: "Date inspector", exact: true })
      .click();
    await inspect(page, "V13", "inspector-26-locations");
    await page
      .locator("#V14")
      .getByLabel("Inspect calendar month")
      .selectOption("3");
    await inspect(page, "V14", "six-week-month");
    await context.close();
  }
  const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    }),
    page = await context.newPage();
  await page.goto("http://127.0.0.1:4173/melbourne-in-motion/#pulse");
  await page.locator("#V01").waitFor();
  const mobile = await page.locator("#V01").evaluate((el) => ({
    natural_height: el.getBoundingClientRect().height,
    stage_height: el.querySelector(".figure-stage").getBoundingClientRect()
      .height,
    page_scrollable: document.documentElement.scrollHeight > innerHeight,
    no_snap:
      getComputedStyle(document.documentElement).scrollSnapType === "none",
    no_page_horizontal_overflow:
      document.documentElement.scrollWidth <= innerWidth + 1,
  }));
  await page.screenshot({ path: "test-results/layout/mobile-390x844.png" });
  await context.close();
  const failed = results.filter((r) => r.problems.length);
  const report = {
    status: failed.length || errors.length ? "failed" : "passed",
    cases: results.length,
    results,
    errors,
    mobile,
    scope:
      "Local production Chrome, actual DOM bounds and optional WebGL canvas at three desktop sizes. Expanded tables/context intentionally extend the document.",
  };
  await writeFile(
    "test-results/layout/report.json",
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(
    JSON.stringify({ cases: results.length, failed, errors, mobile }, null, 2),
  );
  if (failed.length || errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
