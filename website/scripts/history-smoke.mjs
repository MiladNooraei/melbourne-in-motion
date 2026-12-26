import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const base = "http://127.0.0.1:4173/melbourne-in-motion/";
const manifest = JSON.parse(
    await readFile("public/data/v1/manifest.json", "utf8"),
  ),
  source = JSON.parse(
    await readFile(
      "public/data/v1/" + manifest.assets.find((a) => a.id === "history").path,
      "utf8",
    ),
  );
const decode = (k) =>
    source.tables[k].rows.map((r) =>
      Object.fromEntries(source.tables[k].columns.map((c, i) => [c, r[i]])),
    ),
  sign = (n) =>
    `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const browser = await chromium.launch({ channel: "chrome", headless: true }),
  checks = [],
  layouts = [],
  errors = [],
  external = [];
const check = (ok, label) => {
  assert(ok, label);
  checks.push(label);
};
await mkdir("test-results/history", { recursive: true });
try {
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [820, 1180],
    [390, 844],
  ]) {
    const c = await browser.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
        acceptDownloads: true,
      }),
      p = await c.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    p.on("request", (r) => {
      if (
        !r.url().startsWith(base) &&
        !r.url().startsWith("blob:") &&
        !r.url().startsWith("data:")
      )
        external.push(r.url());
    });
    await p.goto(base + "#plateau");
    await p.locator("#V05 [data-effect-id]").first().waitFor();
    const trend = p.locator("#V04"),
      forest = p.locator("#V05");
    async function fit(id, state) {
      const f = p.locator("#" + id);
      await f.evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      await p.waitForTimeout(120);
      const r = await f.evaluate((el) => {
        const b = el.getBoundingClientRect(),
          rail = el.querySelector(".figure-rail"),
          visual = el.querySelector(".figure-visual");
        return {
          top: b.top,
          bottom: b.bottom,
          rail: [rail.clientHeight, rail.scrollHeight],
          visual: [visual.clientHeight, visual.scrollHeight],
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      });
      check(!r.overflow, `${width} ${id} ${state}: no horizontal overflow`);
      if (width >= 1024) {
        check(
          r.top >= 67 && r.bottom <= height + 1,
          `${width} ${id} ${state}: complete chart clears navigation and fits viewport`,
        );
        check(
          r.rail[1] <= r.rail[0] + 3,
          `${width} ${id} ${state}: controls and insight do not overflow`,
        );
        check(
          r.visual[1] <= r.visual[0] + 3,
          `${width} ${id} ${state}: chart and legend fit`,
        );
      }
      layouts.push({ width, height, id, state, ...r });
    }
    async function exactIndex(modern = false, threshold = "0.95/0.9") {
      const [day, annual] = threshold.split("/").map(Number),
        rows = decode(
          modern ? "modern_indices" : "threshold_sensitivity",
        ).filter(
          (r) =>
            modern ||
            (r.day_threshold === day && r.annual_threshold === annual),
        );
      const pts = await trend
        .locator("[data-year]")
        .evaluateAll((es) =>
          es.map((e) => ({ year: +e.dataset.year, value: +e.dataset.index })),
        );
      assert.deepEqual(
        pts,
        rows.map((r) => ({
          year: r.year,
          value: r[modern ? "index_2023_100" : "index_2021_100"],
        })),
      );
      checks.push(
        "Every displayed index equals saved evidence, without an attached CI",
      );
      check(
        !/2,02[1-6]/.test(await trend.innerText()),
        "Year labels are plain years, never grouped numbers",
      );
    }
    async function exactEffects(contrast) {
      const [target, baseline] = contrast.split("/").map(Number),
        modern = baseline === 2023,
        expected = decode(modern ? "modern_effects" : "effects").filter(
          (r) => r.target_year === target && r.baseline_year === baseline,
        ),
        points = await forest.locator("[data-effect-id]").evaluateAll((es) =>
          es.map((e) => ({
            id: +e.dataset.effectId,
            value: +e.dataset.estimate,
            low: +e.dataset.ciLow,
            high: +e.dataset.ciHigh,
          })),
        );
      for (const point of points) {
        const r = expected.find((r) => r.sensor_id === point.id);
        assert.deepEqual(point, {
          id: r.sensor_id,
          value: r.change_percent,
          low: r.ci_low,
          high: r.ci_high,
        });
        checks.push(
          "Point estimate and conditional interval equal the exact saved values",
        );
      }
      const pos = expected.filter((r) => r.change_percent > 0).length,
        neg = expected.filter((r) => r.change_percent < 0).length,
        summary = await forest
          .locator(".history-direction-summary")
          .innerText();
      check(
        summary.includes(`${pos} positive`) &&
          summary.includes(`${neg} negative`),
        "Direction counts update from the selected full cohort, without significance claims",
      );
      const interval = decode(
        modern ? "modern_interval" : "change_intervals",
      ).find((r) => r.target === target && r.baseline === baseline);
      check(
        (await forest.locator(".history-insight").innerText()).includes(
          sign(interval.change_percent),
        ),
        "Cohort context uses the saved matched estimate",
      );
      return expected;
    }
    check(
      (await p.locator(".history-opening-finding").innerText()).includes(
        "−0.66%",
      ),
      "Fixed opening finding remains data-derived with matched context and uncertainty",
    );
    check(
      (await trend.locator(".history-advanced").getAttribute("open")) === null,
      "Advanced analysis collapsed initially",
    );
    for (const f of [trend, forest]) {
      check(
        (await f.locator(".figure-tools > details").count()) === 2,
        "Exactly two supporting sections",
      );
      check(
        (await f.locator(".figure-tools > details[open]").count()) === 0,
        "Supporting sections collapsed initially",
      );
    }
    await exactIndex();
    check(
      (await forest.getByLabel("Compare years").inputValue()) === "2026/2025",
      "Default comparison supports the recent plateau story",
    );
    check(
      (await forest.locator("h3").innerText()) ===
        "Every street tells a different story.",
      "Title fits comparisons with shared or mixed estimated directions",
    );
    check(
      (await trend.locator(".history-trend-headline strong").innerText()) ===
        "After the rise, smaller shifts.",
      "Six-year narrative is supported by saved year-to-year changes",
    );
    check(
      (
        await trend.locator(".history-trend-headline span").innerText()
      ).includes("index-point range"),
      "Numerical range remains as secondary evidence",
    );
    check(
      (await trend.locator(".history-cohort-note").innerText()).includes(
        "10 fixed locations",
      ),
      "Fixed chapter cohort is distinguished from the configurable index cohort",
    );
    await exactEffects("2026/2025");
    const vals = await forest
      .locator("[data-effect-id]")
      .evaluateAll((es) => es.map((e) => +e.dataset.estimate));
    check(
      vals.every((v, i) => !i || vals[i - 1] >= v),
      "Locations sorted highest-to-lowest by default",
    );
    await fit("V04", "primary");
    await p.screenshot({ path: `test-results/history/${width}-V04-final.png` });
    await trend.getByLabel("Explore a year").selectOption("2021");
    check(
      (await trend.locator(".history-insight").innerText()).includes(
        "The benchmark: an index of 100.",
      ),
      "Baseline selection explains 100",
    );
    await trend.locator('[data-year="2021"]').focus();
    await p.keyboard.press("ArrowRight");
    check(
      (await trend.getByLabel("Explore a year").inputValue()) === "2022",
      "Year keyboard navigation updates shared selected year",
    );
    await trend.getByLabel("Explore a year").selectOption("2026");
    await trend.locator(".history-advanced > summary").click();
    const thresholds =
      width === 1440
        ? source.parameters.sensitivity_cohorts.map(
            (c) => `${c.day_threshold}/${c.annual_threshold}`,
          )
        : ["1/0.95"];
    for (const t of thresholds) {
      await trend.getByLabel("Observation completeness").selectOption(t);
      await exactIndex(false, t);
      const [d, a] = t.split("/").map(Number),
        n = source.parameters.sensitivity_cohorts.find(
          (c) => c.day_threshold === d && c.annual_threshold === a,
        ).n;
      check(
        (await trend.locator("figcaption").innerText()).includes(
          `${n}-location`,
        ),
        "Threshold-specific membership count updates",
      );
      check(
        (await forest.locator("[data-effect-id]").count()) === 10,
        "Index sensitivity does not silently change matched-effect cohort",
      );
    }
    await trend
      .getByRole("button", {
        name: "Show threshold sensitivity range",
        exact: true,
      })
      .click();
    check(
      (await trend.locator("[data-sensitivity]").count()) === 2,
      "Sensitivity envelope is split at reporting boundary and labelled not CI",
    );
    await trend.getByLabel("Explore the trend").selectOption("modern");
    await exactIndex(true);
    check(
      await trend.getByLabel("Observation completeness").isDisabled(),
      "Unsupported modern thresholds disabled",
    );
    check(
      (await trend.getByLabel("Observation completeness").inputValue()) ===
        "0.95/0.9",
      "Modern threshold control shows actual fixed thresholds",
    );
    check(
      (await trend.locator("[data-sensitivity]").count()) === 0,
      "No unsupported modern sensitivity envelope",
    );
    await exactEffects("2026/2023");
    await trend.locator(".history-advanced > summary").click();
    await fit("V04", "modern");
    await p.screenshot({
      path: `test-results/history/${width}-V04-modern.png`,
    });
    await forest.getByLabel("Compare years").selectOption("2026/2025");
    await fit("V05", "primary");
    await p.screenshot({ path: `test-results/history/${width}-V05-final.png` });
    for (const contrast of [
      "2025/2021",
      "2026/2021",
      "2026/2023",
      "2026/2025",
    ]) {
      await forest.getByLabel("Compare years").selectOption(contrast);
      await exactEffects(contrast);
      await fit("V05", contrast);
    }
    const expected = await exactEffects("2026/2025"),
      id = expected[0].sensor_id,
      selection = expected.find((r) => r.sensor_id === id);
    await forest.locator(`[data-effect-id="${id}"]`).focus();
    await p.keyboard.press("Enter");
    check(
      (await forest.getByLabel("Explore a location").inputValue()) ===
        String(id),
      "Forest selection works by keyboard",
    );
    let insight = await forest.locator(".history-insight").innerText();
    check(
      insight.includes(sign(selection.change_percent)) &&
        insight.includes(sign(selection.ci_low)) &&
        insight.includes(sign(selection.ci_high)) &&
        insight.includes("Across all 10 locations:"),
      "Selected-location insight includes exact estimate, conditional interval and cohort context",
    );
    await fit("V05", "selected location");
    await p.screenshot({
      path: `test-results/history/${width}-V05-selected.png`,
    });
    const oldZero = await forest.locator("[data-zero-line]").getAttribute("x1");
    check(
      (await forest.getByLabel("Show selected location only").count()) === 0,
      "Selected-only checkbox removed",
    );
    check(
      (await forest.locator("[data-effect-id]").count()) === 10,
      "Full comparison remains visible when a location is selected",
    );
    check(
      (await forest
        .locator('[data-effect-id][aria-pressed="true"]')
        .getAttribute("data-effect-id")) === String(id),
      "Selected location stays highlighted within full comparison",
    );
    check(
      (await forest.locator("[data-zero-line]").getAttribute("x1")) === oldZero,
      "Forest quantitative scale unchanged by selection",
    );
    await forest.locator("[data-effect-id]").last().click();
    check(
      (await forest.getByLabel("Explore a location").inputValue()) !==
        String(id),
      "Direct chart click synchronizes location selector",
    );
    await fit("V05", "clicked location");
    await forest.getByLabel("Sort locations").selectOption("ascending");
    const asc = await forest
      .locator("[data-effect-id]")
      .evaluateAll((es) => es.map((e) => +e.dataset.estimate));
    check(
      asc.every((v, i) => !i || asc[i - 1] <= v),
      "Alternative low-to-high sort works",
    );
    await forest.getByLabel("Sort locations").selectOption("sensor");
    check(
      (await forest
        .locator("[data-effect-id]")
        .first()
        .getAttribute("data-effect-id")) === "2",
      "Original sensor ordering preserved",
    );
    await forest.getByLabel("Sort locations").selectOption("effect");
    for (const f of [trend, forest]) {
      await f.getByText("View data & download", { exact: true }).click();
      await f.getByLabel("Show statistical and coverage fields").check();
      check(
        !/2,02[1-6]/.test(await f.locator("table").innerText()),
        "Readable table years without raw JSON metadata",
      );
      const event = p.waitForEvent("download");
      await f
        .getByRole("button", { name: "Download this selection", exact: true })
        .click();
      const download = await event,
        json = JSON.parse(await readFile(await download.path(), "utf8"));
      check(
        json.parameters.sensitivity_cohorts.length === 9,
        "Selection download retains original cohort memberships",
      );
      check(
        json.rows.length === (f === trend ? 6 : 10),
        "Selection download retains all displayed rows",
      );
      if (f === forest)
        for (const r of json.rows) {
          const src = expected.find((s) => s.sensor_id === r.sensor_id);
          for (const k of source.tables.effects.columns)
            assert.equal(r[k], src[k]);
          checks.push(
            "Download retains every original statistical field and full saved precision",
          );
        }
      const allEvent = p.waitForEvent("download");
      await f
        .getByRole("button", {
          name: "Download complete evidence",
          exact: true,
        })
        .click();
      const all = await allEvent;
      assert.deepEqual(
        JSON.parse(await readFile(await all.path(), "utf8")),
        source,
      );
      checks.push("Complete-evidence download is the unchanged source asset");
      await f.getByText("View data & download", { exact: true }).click();
      await f.getByText("How to read this chart", { exact: true }).click();
      check(
        (await f.locator(".history-guide-grid").innerText()).includes(
          "Melbourne local time",
        ),
        "Reading guide renders human dates and time zone",
      );
      check(
        !(await f.locator(".history-guide-grid").innerText()).includes(
          "undefined",
        ),
        "Reading guide has no undefined period metadata",
      );
      const a = await new AxeBuilder({ page: p })
        .include("#" + (await f.getAttribute("id")))
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      check(
        a.violations.length === 0,
        `Reading guide and controls accessibility ${JSON.stringify(a.violations)}`,
      );
      await f.getByText("How to read this chart", { exact: true }).click();
    }
    await forest.getByLabel("Compare years").selectOption("2026/2023");
    await forest.getByLabel("Explore a location").selectOption("117");
    await fit("V05", "modern selected location");
    await p.screenshot({
      path: `test-results/history/${width}-V05-modern-selected.png`,
    });
    check(
      (await p.locator("#plateau").innerText()).includes(
        "The overall picture may be steady, but every street has a rhythm of its own.",
      ),
      "Requested closing narrative retained",
    );
    await c.close();
  }
  check(errors.length === 0, `No browser errors: ${errors}`);
  check(external.length === 0, "No external runtime requests");
  await writeFile(
    "test-results/history/report.json",
    JSON.stringify(
      {
        checks: checks.length,
        layouts: layouts.length,
        errors,
        external,
        results: layouts,
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify(
      { checks: checks.length, layouts: layouts.length, errors, external },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
