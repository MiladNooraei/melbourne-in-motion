import { chromium } from "@playwright/test";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
const base = "http://127.0.0.1:4173/melbourne-in-motion/";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const checks = [],
  layouts = [],
  errors = [],
  accessibility = [];
const assert = (ok, label) => {
  if (!ok) throw Error(label);
  checks.push(label);
};
await mkdir("test-results/begin-v01", { recursive: true });
const m = JSON.parse(await readFile("public/data/v1/manifest.json", "utf8"));
const locationAsset = JSON.parse(
  await readFile(
    "public/data/v1/" + m.assets.find((a) => a.id === "rhythm-locations").path,
    "utf8",
  ),
);
const bootstrapAsset = JSON.parse(
  await readFile(
    "public/data/v1/" + m.assets.find((a) => a.id === "bootstrap").path,
    "utf8",
  ),
);
const networkRows = bootstrapAsset.tables.hourly.rows.map((r) =>
  Object.fromEntries(
    bootstrapAsset.tables.hourly.columns.map((key, i) => [key, r[i]]),
  ),
);
const t = locationAsset.tables.hourly,
  localRows = t.rows.map((r) =>
    Object.fromEntries(t.columns.map((key, i) => [key, r[i]])),
  );
async function bounds(page, state) {
  await page.locator("#pulse").evaluate((el) =>
    scrollTo({
      top:
        el.getBoundingClientRect().top +
        scrollY -
        document.querySelector(".nav").getBoundingClientRect().height -
        8,
      behavior: "instant",
    }),
  );
  await page.waitForTimeout(120);
  const r = await page.locator("#V01").evaluate((el) => {
    const b = el.getBoundingClientRect(),
      rail = el.querySelector(".figure-controls"),
      visual = el.querySelector(".v01-plot"),
      readout = el.querySelector(".figure-readout"),
      opening = document
        .querySelector("#pulse > .chapter-lead")
        .getBoundingClientRect(),
      svg = el.querySelector("svg"),
      rect = svg.getBoundingClientRect(),
      vb = svg.viewBox.baseVal;
    const scale = Math.min(rect.width / vb.width, rect.height / vb.height);
    return {
      viewport: [innerWidth, innerHeight],
      top: opening.top,
      bottom: b.bottom,
      height: b.height,
      rail: [rail.clientHeight, rail.scrollHeight],
      visual: [visual.clientHeight, visual.scrollHeight],
      readout: [readout.clientHeight, readout.scrollHeight],
      label_pixels: Math.min(
        ...Array.from(svg.querySelectorAll(".v01-radial-grid text")).map(
          (t) => parseFloat(getComputedStyle(t).fontSize) * scale,
        ),
      ),
      no_page_overflow: document.documentElement.scrollWidth <= innerWidth + 1,
    };
  });
  layouts.push({ state, ...r });
  assert(
    r.top >= 68 &&
      r.bottom <= r.viewport[1] - 4 &&
      r.rail[1] <= r.rail[0] + 3 &&
      r.visual[1] <= r.visual[0] + 3 &&
      r.readout[1] <= r.readout[0] + 3 &&
      r.no_page_overflow,
    `${r.viewport.join("×")} ${state}: chapter opening and complete V01 fit together without clipping or scrolling`,
  );
  if (Number.isFinite(r.label_pixels))
    assert(
      r.label_pixels >= 12,
      `${r.viewport.join("×")} ${state}: hour labels remain at least 12px`,
    );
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
    await page.goto(base);
    await page.locator("#intro-heading").waitFor();
    assert(
      (await page
        .locator("#intro svg,#intro input,#intro select,#intro button")
        .count()) === 0,
      `${width} Begin has no duplicated clock or chart controls`,
    );
    const intro = await page.locator("#intro").evaluate((el) => ({
      bottom: el.getBoundingClientRect().bottom,
      viewport: innerHeight,
      content: el.scrollHeight,
      height: el.clientHeight,
      text: el.textContent,
    }));
    assert(
      intro.bottom <= intro.viewport + 1 && intro.content <= intro.height + 1,
      `${width} complete Begin fits one viewport`,
    );
    for (const text of [
      "When does Melbourne come alive?",
      "Pedestrian sensors monitored",
      "not necessarily simultaneously",
      "4.20",
      "million",
      "113",
      "98,566",
      "15,752",
      "City of Melbourne municipality",
      "Not Greater Melbourne.",
      "January 2021–23 December 2026",
      "2021–2025",
      "official City of Melbourne open data",
    ])
      assert(intro.text.includes(text), `${width} Begin contains ${text}`);
    await page.screenshot({
      path: `test-results/begin-v01/intro-${width}x${height}.png`,
    });
    await page.locator("#intro .begin").click();
    await page.locator("#V01 svg").waitFor();
    const heading = await page
      .locator("#pulse > .chapter-lead")
      .evaluate((el) => ({
        top: el.getBoundingClientRect().top,
        nav: document.querySelector(".nav").getBoundingClientRect().bottom,
      }));
    assert(
      heading.top > heading.nav,
      `${width} chapter introduction clears sticky navigation`,
    );
    await bounds(page, "compare");
    assert(
      (await page.locator("#V01 .v01-sector").count()) === 48,
      `${width} compare mode renders both 24-hour profiles without obstruction`,
    );
    const readout = page.locator("#V01 .v01-selection");
    assert(
      (await readout.textContent()).includes("9.54%"),
      `${width} selected weekday value agrees with the validated profile`,
    );
    assert(
      (await page.locator(".pulse-fixed-finding").textContent()).includes(
        "The weekend peak arrives three hours earlier.",
      ),
      `${width} comparative insight follows approved peak times`,
    );
    await page.screenshot({
      path: `test-results/begin-v01/clock-${width}x${height}.png`,
    });
    assert(
      (
        await page
          .locator("#V01 .figure-tools > details > summary")
          .allTextContents()
      )
        .map((t) => t.trim())
        .join("|") === "View data & download|How to read this chart",
      `${width} V01 has exactly two friendly expandable sections`,
    );
    assert(
      (await page.locator("#V01 .v01-insight").count()) === 0,
      `${width} default discovery is not repeated inside V01`,
    );
    assert(
      (await page.locator("#V01 .v01-measure-help").textContent()).includes(
        "Higher share need not mean more movements.",
      ),
      `${width} daily-share explanation distinguishes timing from volume`,
    );
    await page.locator("#V01 .v01-data > summary").click();
    const headers = await page.locator("#V01 thead th").allTextContents();
    assert(
      headers.includes("Time") &&
        headers.includes("Daily activity share (%)") &&
        headers.some((s) => s.includes("Median hourly movement rate")) &&
        !headers.some((s) =>
          /Is Weekend|Mean Profile Percent|is_weekend/.test(s),
        ),
      `${width} table headings are user-friendly and aggregation-specific`,
    );
    const cells = await page
      .locator("#V01 tbody tr")
      .first()
      .locator("td")
      .allTextContents();
    assert(
      /AM|PM/.test(cells[0]) &&
        cells[0].includes("–") &&
        /^\d[\d,]*\.\d{2}%$/.test(cells[1]) &&
        /^\d[\d,]*\.\d$/.test(cells[2]),
      `${width} time intervals, two-decimal shares and one-decimal rates are formatted correctly`,
    );
    const tableAxe = await new AxeBuilder({ page })
      .include("#V01 .v01-data")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    accessibility.push({
      viewport: [width, height],
      state: "expanded data table",
      violations: tableAxe.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      })),
      incomplete: tableAxe.incomplete.map((v) => v.id),
    });
    const downloadPromise = page.waitForEvent("download");
    await page
      .locator("#V01")
      .getByRole("button", { name: "Download data (JSON)" })
      .click();
    const download = await downloadPromise;
    const stream = await download.createReadStream();
    let content = "";
    for await (const chunk of stream) content += chunk.toString();
    const exported = JSON.parse(content);
    assert(
      exported.rows.length === 48 &&
        exported.rows.every((row) => {
          const original = networkRows.find(
            (r) => r.hour === row.hour && r.is_weekend === row.is_weekend,
          );
          return Object.entries(original).every(
            ([key, value]) => row[key] === value,
          );
        }),
      `${width} downloaded selection preserves every original numerical value at full precision`,
    );
    await page.locator("#V01 .v01-data > summary").click();
    await page.locator("#V01 .v01-guide > summary").click();
    const guide = await page.locator("#V01 .v01-guide").textContent();
    assert(
      guide.includes("Period: 1 January – 31 December 2025") &&
        guide.includes("Time zone: Melbourne local time") &&
        guide.includes("363 ordinary days") &&
        guide.includes("2026 is partial") &&
        !guide.includes("{") &&
        !guide.includes("Australia/Melbourne"),
      `${width} reading guide has readable period metadata and documented cohort rationale`,
    );
    const guideAxe = await new AxeBuilder({ page })
      .include("#V01 .v01-guide")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    accessibility.push({
      viewport: [width, height],
      state: "expanded guide",
      violations: guideAxe.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      })),
      incomplete: guideAxe.incomplete.map((v) => v.id),
    });
    await page.locator("#V01 .v01-guide > summary").click();
    for (const day of ["Weekdays", "Weekends"]) {
      await page
        .locator("#V01")
        .getByRole("button", { name: day, exact: true })
        .click();
      assert(
        (await page.locator("#V01 .v01-sector").count()) === 24,
        `${width} ${day} has exactly 24 hour bars`,
      );
      await bounds(page, day);
    }
    await page
      .locator("#V01")
      .getByRole("button", { name: "Compare both", exact: true })
      .click();
    await page
      .locator("#V01")
      .getByLabel("Explore a location")
      .selectOption("9");
    await page
      .locator("#V01 figcaption")
      .filter({ hasText: "Southern Cross Station" })
      .waitFor();
    await page.waitForFunction(
      () => document.querySelectorAll("#V01 .v01-sector").length === 48,
    );
    await page.locator("#V01").getByLabel("Explore the time").fill("17");
    const expected = localRows
      .find((r) => r.sensor_id === 9 && r.is_weekend === false && r.hour === 17)
      .profile_percent.toLocaleString("en-AU", { maximumFractionDigits: 2 });
    assert(
      (await readout.textContent()).includes(expected + "%"),
      `${width} local selected value matches the exact saved source row`,
    );
    await bounds(page, "location-and-pinned-hour");
    assert(
      (await page.locator(".pulse-fixed-finding").textContent()).includes(
        "5 PM",
      ) &&
        (await page.locator(".pulse-fixed-finding").textContent()).includes(
          "2 PM",
        ) &&
        (await page.locator("#V01 .v01-insight-scope").textContent()).includes(
          "Selected location",
        ),
      `${width} fixed chapter finding remains distinct from selected-location insights`,
    );
    await page.locator("#V01 .v01-data > summary").click();
    assert(
      (await page.locator("#V01 thead th").allTextContents()).some((s) =>
        s.includes("Mean hourly movement rate"),
      ),
      `${width} individual-location table uses mean rather than median rate labels`,
    );
    await page.locator("#V01 .v01-data > summary").click();

    await page
      .locator("#V01")
      .getByRole("button", { name: "Hourly rate", exact: true })
      .click();
    await bounds(page, "local-hourly-rate");
    assert(
      (await page.locator("#V01 .v01-measure-help").textContent()).includes(
        "This location’s mean rate.",
      ),
      `${width} hourly-rate explanation uses the documented local aggregation`,
    );
    assert(
      (await page.locator("#V01 figcaption").textContent()).includes(
        "Mean movements/hour",
      ),
      `${width} local hourly rate keeps its mean-rate definition`,
    );
    await page
      .locator("#V01")
      .getByRole("button", { name: "Linear alternative" })
      .click();
    assert(
      (await page.locator("#V01 .is-linear svg > path").count()) === 2,
      `${width} linear comparison preserves both profiles`,
    );
    await bounds(page, "linear");
    const linearAxe = await new AxeBuilder({ page })
      .include("#V01")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    accessibility.push({
      viewport: [width, height],
      state: "linear comparison",
      violations: linearAxe.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      })),
      incomplete: linearAxe.incomplete.map((v) => v.id),
    });

    await page
      .locator("#V01")
      .getByRole("button", { name: "Radial clock", exact: true })
      .click();
    await page
      .locator("#V01")
      .getByRole("button", { name: "Daily share (%)", exact: true })
      .click();
    await page
      .locator("#V01")
      .getByLabel("Explore a location")
      .selectOption("0");
    await page.waitForFunction(() =>
      document
        .querySelector("#V01 figcaption")
        .textContent.includes("26 selected locations"),
    );
    if (await page.getByRole("button", { name: "Release hour" }).isVisible())
      await page.getByRole("button", { name: "Release hour" }).click();
    await page.locator('#V01 [data-hour="10"]').hover();
    assert(
      (await page.locator("#V01 .v01-selected-hour").textContent()).includes(
        "10 AM",
      ),
      `${width} hovering previews the selected hour`,
    );
    await page.locator('#V01 [data-hour="10"]').click();
    await page.locator('#V01 [data-hour="11"]').hover();
    assert(
      (await page.locator("#V01 .v01-selected-hour").textContent()).includes(
        "10 AM",
      ),
      `${width} clicking holds the hour while other hours are hovered`,
    );
    await page.locator('#V01 [data-hour="10"]').focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    assert(
      (await page
        .locator('#V01 [data-hour="11"]')
        .getAttribute("aria-pressed")) === "true",
      `${width} arrow/Enter exploration works with a single keyboard entry`,
    );
    const axe = await new AxeBuilder({ page })
      .include("#intro")
      .include("#pulse > .chapter-lead")
      .include("#V01")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    accessibility.push({
      viewport: [width, height],
      violations: axe.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      })),
      incomplete: axe.incomplete.map((v) => v.id),
    });
    await context.close();
  }
  const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    }),
    page = await context.newPage();
  await page.goto(base);
  await page.locator("#intro-heading").waitFor();
  await page.screenshot({ path: "test-results/begin-v01/intro-mobile.png" });
  await page.locator("#pulse").scrollIntoViewIfNeeded();
  await page.locator("#V01 svg").waitFor();
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "Mobile keeps natural vertical flow without page-wide horizontal overflow",
  );
  assert(
    (await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    )) === "auto",
    "Reduced motion disables smooth scrolling",
  );
  await page.locator("#V01").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/begin-v01/clock-mobile.png" });
  const axe = await new AxeBuilder({ page })
    .include("#intro")
    .include("#pulse > .chapter-lead")
    .include("#V01")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  accessibility.push({
    viewport: [390, 844],
    violations: axe.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        summary: n.failureSummary,
      })),
    })),
    incomplete: axe.incomplete.map((v) => v.id),
  });
  await context.close();
  const violations = accessibility.reduce((n, r) => n + r.violations.length, 0);
  const report = {
    status: violations || errors.length ? "failed" : "passed",
    checks,
    check_count: checks.length,
    layouts,
    accessibility,
    console_errors: errors,
    browser: await browser.version(),
    scope:
      "Begin and V01 only. Desktop viewport, interaction, saved-value agreement, keyboard and reduced-motion checks; mobile uses natural vertical flow.",
  };
  await writeFile(
    "test-results/begin-v01/report.json",
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(
    JSON.stringify(
      { checks: checks.length, layouts: layouts.length, violations, errors },
      null,
      2,
    ),
  );
  if (violations || errors.length) process.exitCode = 1;
} catch (error) {
  await writeFile(
    "test-results/begin-v01/report.json",
    JSON.stringify(
      {
        status: "failed",
        checks,
        layouts,
        accessibility,
        errors,
        failure: String(error),
      },
      null,
      2,
    ),
  );
  throw error;
} finally {
  await browser.close();
}
