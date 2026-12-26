import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const base = "http://127.0.0.1:4173/melbourne-in-motion/",
  manifest = JSON.parse(await readFile("public/data/v1/manifest.json", "utf8")),
  load = async (id) =>
    JSON.parse(
      await readFile(
        "public/data/v1/" + manifest.assets.find((a) => a.id === id).path,
        "utf8",
      ),
    ),
  network = await load("anomaly-network"),
  shards = {
    2025: await load("anomalies-2025"),
    2026: await load("anomalies-2026"),
  },
  decode = (a, k) =>
    a.tables[k].rows.map((r) =>
      Object.fromEntries(a.tables[k].columns.map((c, i) => [c, r[i]])),
    ),
  scores = (y) =>
    decode(shards[y], "scores").map((r) => ({
      ...r,
      date: shards[y].parameters.dates[r.date_index],
    })),
  checks = [],
  layouts = [],
  errors = [],
  external = [];
const check = (ok, label) => {
  assert(ok, label);
  checks.push(label);
};
await mkdir("test-results/anomaly", { recursive: true });
const b = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [820, 1180],
    [390, 844],
    [320, 740],
    [768, 1024],
  ]) {
    const c = await b.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
        hasTouch: width < 1024,
        acceptDownloads: true,
      }),
      p = await c.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    p.on("request", (r) => {
      if (![base, "blob:", "data:"].some((v) => r.url().startsWith(v)))
        external.push(r.url());
    });
    await p.goto(base + "#extraordinary");
    const f = p.locator("#V13");
    await f.locator("[data-calendar-date]").first().waitFor();
    check(
      (await p.locator(".anomaly-opening aside strong").innerText()) ===
        "23 of 26",
      "Fixed verified chapter finding",
    );
    check(
      (await p.locator(".anomaly-opening .chapter-label").innerText()).includes(
        "WHEN DOES MELBOURNE BREAK ITS USUAL RHYTHM?",
      ),
      "Approved opening question",
    );
    await p
      .locator("#extraordinary")
      .evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    await p.screenshot({ path: `test-results/anomaly/${width}-opening.png` });
    const yearLabel = await f
      .getByLabel("Anomaly year", { exact: true })
      .evaluate((el) => {
        const style = getComputedStyle(el),
          canvas = document.createElement("canvas"),
          ctx = canvas.getContext("2d");
        ctx.font = style.font;
        return {
          label: el.selectedOptions[0].textContent,
          needed: ctx.measureText(el.selectedOptions[0].textContent).width,
          available:
            el.clientWidth -
            parseFloat(style.paddingLeft) -
            parseFloat(style.paddingRight) -
            24,
        };
      });
    check(
      yearLabel.label === "2026 (partial)" &&
        yearLabel.available >= yearLabel.needed,
      "Full partial-year label fits without truncation",
    );
    check(
      (await f.locator(".anomaly-color-limit").innerText()).includes(
        "not capped",
      ),
      "Legend explicitly explains color saturation without capping scores",
    );
    async function fit(state) {
      await f.evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      await p.waitForTimeout(80);
      const r = await f.evaluate((el) => {
        const b = el.getBoundingClientRect(),
          rail = el.querySelector(".figure-rail"),
          v = el.querySelector(".figure-visual"),
          row = el.querySelector(".anomaly-location-row");
        return {
          top: b.top,
          bottom: b.bottom,
          rail: [rail.clientHeight, rail.scrollHeight],
          visual: [v.clientHeight, v.scrollHeight],
          row: row?.getBoundingClientRect().height,
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      });
      check(
        await f.evaluate(
          (el) =>
            el.getBoundingClientRect().right <= innerWidth + 1 &&
            [...el.querySelectorAll("*")]
              .filter(
                (e) => e.checkVisibility() && !e.closest("details:not([open])"),
              )
              .every((e) => e.getBoundingClientRect().right <= innerWidth + 1),
        ),
        `${width} ${state}: no Chapter 07 horizontal overflow`,
      );
      if (width >= 390)
        check(!r.overflow, `${width} ${state}: no horizontal page overflow`);
      if (width >= 1024) {
        check(
          r.top >= 67 && r.bottom <= height + 1,
          `${width} ${state}: complete frame fits viewport`,
        );
        check(
          r.rail[1] <= r.rail[0] + 3,
          `${width} ${state}: control/readout fit`,
        );
        check(
          r.visual[1] <= r.visual[0] + 4,
          `${width} ${state}: calendar/chart fit`,
        );
      }
      layouts.push({ width, height, state, ...r });
    }
    function expectedDate(y, date, threshold, direction) {
      const rs = scores(y).filter((r) => r.date === date),
        r = decode(network, "calendar").find(
          (r) => r.observation_date === date,
        );
      return {
        rs,
        median: r?.median_z ?? null,
        count: rs.length
          ? rs.filter((r) =>
              direction === "negative"
                ? r.robust_z < -threshold
                : r.robust_z > threshold,
            ).length
          : null,
        n: rs.length || null,
      };
    }
    async function summary(
      y = 2026,
      date = "2026-10-25",
      threshold = 4,
      direction = "negative",
    ) {
      const exp = expectedDate(y, date, threshold, direction),
        med = await f
          .locator(
            ".anomaly-date-metrics>div:first-child>strong,.anomaly-inspector-median",
          )
          .getAttribute("data-date-median"),
        count = await f
          .locator(
            ".anomaly-date-metrics .readout,.anomaly-inspector-heading>span",
          )
          .getAttribute("data-flagged"),
        n = await f
          .locator(
            ".anomaly-date-metrics .readout,.anomaly-inspector-heading>span",
          )
          .getAttribute("data-scored");
      check(
        exp.median === null ? med === null : Number(med) === exp.median,
        "Selected-date network median is exact or unsupported",
      );
      check(
        exp.count === null ? count === null : Number(count) === exp.count,
        "Flagged count uses full selected-date shard",
      );
      check(
        exp.n === null ? n === null : Number(n) === exp.n,
        "Denominator is all supported date locations",
      );
      const flagColor = await f
        .locator(
          ".anomaly-date-metrics .readout,.anomaly-inspector-heading>span",
        )
        .evaluate((e) => getComputedStyle(e).color);
      check(
        flagColor ===
          (direction === "negative"
            ? "rgb(110, 170, 255)"
            : "rgb(245, 184, 90)"),
        "Flagged-location statistic follows below/above semantic color",
      );
      return exp;
    }
    async function exactCalendar(
      y = 2026,
      threshold = 4,
      direction = "negative",
    ) {
      const cal = decode(network, "calendar").filter((r) =>
          r.observation_date.startsWith(String(y)),
        ),
        dom = await f.locator("[data-calendar-date]").evaluateAll((es) =>
          es.map((e) => ({
            date: e.dataset.calendarDate,
            median: e.hasAttribute("data-median") ? +e.dataset.median : null,
            count: e.hasAttribute("data-candidates")
              ? +e.dataset.candidates
              : null,
            n: e.hasAttribute("data-scored") ? +e.dataset.scored : null,
            fill: e.getAttribute("fill"),
          })),
        );
      check(dom.length === cal.length, "Entire source calendar retained");
      const all = scores(y);
      for (const r of cal) {
        const d = dom.find((d) => d.date === r.observation_date),
          rs = all.filter((s) => s.date === r.observation_date),
          count = rs.length
            ? rs.filter((s) =>
                direction === "negative"
                  ? s.robust_z < -threshold
                  : s.robust_z > threshold,
              ).length
            : null;
        check(
          d.median === r.median_z &&
            d.count === count &&
            d.n === (rs.length || null),
          "Every calendar value and active candidate count matches evidence",
        );
        if (r.median_z === null)
          check(
            d.fill.startsWith("url("),
            "Unsupported date is hatched, not zero-colored",
          );
      }
      return dom.map((r) => [
        r.date,
        r.median,
        r.fill.startsWith("url(") ? "unsupported-pattern" : r.fill,
      ]);
    }
    async function exactInspector(
      y = 2026,
      date = "2026-10-25",
      threshold = 4,
      direction = "negative",
      sensor = 0,
    ) {
      const expected = expectedDate(y, date, threshold, direction).rs.filter(
          (r) => !sensor || r.sensor_id === sensor,
        ),
        dom = await f.locator("[data-inspector-id]").evaluateAll((es) =>
          es.map((e) => ({
            id: +e.dataset.inspectorId,
            observed: +e.dataset.observed,
            reference: +e.dataset.reference,
            score: +e.dataset.score,
            flagged: e.dataset.flagged === "true",
            positions: [...e.querySelectorAll("circle")].map(
              (c) => +c.getAttribute("cx"),
            ),
          })),
        );
      check(
        dom.length === expected.length,
        "Inspector retains every available selected row",
      );
      for (const r of expected) {
        const d = dom.find((v) => v.id === r.sensor_id);
        check(
          d.observed === r.observed_hourly_rate &&
            d.reference === r.reference_median &&
            d.score === r.robust_z,
          "Exact observed/reference/residual fields",
        );
        check(
          d.flagged ===
            (direction === "negative"
              ? r.robust_z < -threshold
              : r.robust_z > threshold),
          "Inspector candidate classification exact",
        );
        check(
          d.positions.every((x) => x >= 7 && x <= 213),
          "Both markers stay inside the common rate plot",
        );
      }
      return expected;
    }
    await summary();
    const originalColors = await exactCalendar();
    check(
      (await f.locator(".figure-tools>details").count()) === 2,
      "Exactly two full-width disclosures",
    );
    check(
      (await f.locator(".anomaly-advanced[open]").count()) === 0,
      "Advanced screening initially collapsed",
    );
    await fit("default Calendar");
    await p.screenshot({
      path: `test-results/anomaly/${width}-calendar-viewport.png`,
    });
    await f.screenshot({
      path: `test-results/anomaly/${width}-calendar-figure.png`,
    });
    const evidence = f.locator("[data-evidence-location]"),
      firstLead = Number(
        await evidence.first().getAttribute("data-evidence-location"),
      );
    await evidence.first().click();
    check(
      (await f
        .getByLabel("Inspector location view", { exact: true })
        .inputValue()) === String(firstLead),
      "Evidence click selects its location filter",
    );
    check(
      (await f
        .getByLabel("Choose anomaly date", { exact: true })
        .inputValue()) === "2026-10-25",
      "Evidence click carries the corresponding held date",
    );
    check(
      await p.evaluate(
        (id) =>
          document.activeElement?.getAttribute("data-inspector-id") ===
          String(id),
        firstLead,
      ),
      "Evidence action hands keyboard focus to selected inspector row",
    );
    await exactInspector(2026, "2026-10-25", 4, "negative", firstLead);
    await fit("evidence location inspector");
    await f.getByRole("button", { name: "Calendar", exact: true }).click();
    const secondLead = Number(
      await evidence.nth(1).getAttribute("data-evidence-location"),
    );
    await evidence.first().focus();
    await p.keyboard.press("ArrowDown");
    check(
      await p.evaluate(
        (id) =>
          document.activeElement?.getAttribute("data-evidence-location") ===
          String(id),
        secondLead,
      ),
      "Evidence rows support arrow-key navigation",
    );
    await p.keyboard.press("Enter");
    check(
      (await f
        .getByLabel("Inspector location view", { exact: true })
        .inputValue()) === String(secondLead),
      "Keyboard activates corresponding date/location",
    );
    await f
      .getByRole("button", { name: "Reset anomaly exploration", exact: true })
      .click();
    const next = f.locator('[data-month-date="2026-10-26"]');
    await next.hover();
    await summary(2026, "2026-10-26");
    check(
      (await f
        .getByLabel("Choose anomaly date", { exact: true })
        .inputValue()) === "2026-10-25",
      "Hover previews without changing held date",
    );
    await p.mouse.move(0, 0);
    await summary();
    const jan = f.locator('[data-calendar-date="2026-01-10"]');
    await jan.click();
    check(
      (await f
        .getByLabel("Explore anomaly month", { exact: true })
        .inputValue()) === "1",
      "Annual click synchronizes month",
    );
    await jan.focus();
    await p.keyboard.press("ArrowRight");
    check(
      (await f
        .getByLabel("Choose anomaly date", { exact: true })
        .inputValue()) === "2026-01-11",
      "Annual keyboard selection synchronizes date",
    );
    await p.keyboard.press("End");
    await summary(2026, "2026-12-23");
    check(
      (await f
        .locator('[data-month-date="2026-12-23"].unsupported')
        .count()) === 1,
      "Unsupported day remains discoverable in month",
    );
    await f
      .getByRole("button", { name: "Date inspector", exact: true })
      .click();
    await exactInspector(2026, "2026-12-23");
    check(
      (await f.locator(".anomaly-empty").innerText()).includes("not zero"),
      "Empty inspector explicitly avoids zero interpretation",
    );
    await fit("unsupported Date inspector");
    await f
      .getByRole("button", { name: "Reset anomaly exploration", exact: true })
      .click();
    await f.locator(".anomaly-advanced>summary").click();
    await f
      .getByLabel("Screening threshold", { exact: true })
      .selectOption("5");
    await f.locator(".anomaly-advanced>summary").click();
    await summary(2026, "2026-10-25", 5);
    assert.deepEqual(await exactCalendar(2026, 5), originalColors);
    checks.push("Threshold changes candidates without recoloring residuals");
    check(
      (await f
        .locator("[data-active-threshold]")
        .getAttribute("data-active-threshold")) === "5",
      "Active threshold visible while advanced collapsed",
    );
    await f
      .getByRole("button", { name: "Above reference", exact: true })
      .click();
    await summary(2026, "2026-10-25", 5, "positive");
    assert.deepEqual(await exactCalendar(2026, 5, "positive"), originalColors);
    checks.push("Direction leaves calendar residual values/colors unchanged");
    const positiveDate = scores(2026).find((r) => r.robust_z > 5).date;
    await f
      .getByLabel("Choose anomaly date", { exact: true })
      .fill(positiveDate);
    await summary(2026, positiveDate, 5, "positive");
    check(
      (await f
        .locator("[data-evidence-location] b")
        .first()
        .evaluate((e) => getComputedStyle(e).color)) === "rgb(245, 184, 90)",
      "Above-reference evidence scores are amber",
    );

    await f
      .getByRole("button", { name: "Reset anomaly exploration", exact: true })
      .click();
    await f
      .getByRole("button", { name: "Date inspector", exact: true })
      .click();
    await summary();
    const allRows = await exactInspector();
    await fit("26-location Date inspector");
    await p.screenshot({
      path: `test-results/anomaly/${width}-inspector-viewport.png`,
    });
    await f.screenshot({
      path: `test-results/anomaly/${width}-inspector-figure.png`,
    });
    const chosen = allRows.find((r) => r.sensor_id === 3) ?? allRows[0],
      button = f.locator(`[data-inspector-id="${chosen.sensor_id}"]`);
    await button.hover();
    check(
      Number(
        await f
          .locator("[data-local-observed]")
          .getAttribute("data-local-observed"),
      ) === chosen.observed_hourly_rate,
      "Location hover previews exact rate",
    );
    await button.focus();
    await p.keyboard.press("Enter");
    await p.mouse.move(0, 0);
    check(
      (await button.getAttribute("aria-pressed")) === "true",
      "Keyboard holds a location",
    );
    check(
      Number(
        await f
          .locator("[data-local-reference]")
          .getAttribute("data-local-reference"),
      ) === chosen.reference_median,
      "Held local reference matches evidence",
    );
    await f
      .getByLabel("Inspector location view", { exact: true })
      .selectOption(String(chosen.sensor_id));
    await exactInspector(2026, "2026-10-25", 4, "negative", chosen.sensor_id);
    await summary();
    await fit("one-location Date inspector");
    await f.getByRole("button", { name: "Calendar", exact: true }).click();
    check(
      (await f
        .getByLabel("Choose anomaly date", { exact: true })
        .inputValue()) === "2026-10-25",
      "Mode switch preserves date",
    );
    await f.getByLabel("Anomaly year", { exact: true }).selectOption("2025");
    await f
      .locator('[data-calendar-date="2025-01-01"]')
      .waitFor()
      .catch(async (error) => {
        console.error({ width, state: (await f.innerText()).slice(0, 1200) });
        throw error;
      });
    await summary(2025, "2025-01-01");
    await exactCalendar(2025);
    await f
      .getByLabel("Explore anomaly month", { exact: true })
      .selectOption("3");
    await summary(2025, "2025-03-01");
    check(
      (await f
        .locator('[data-month-date="2025-03-31"]')
        .evaluate((e) => e.style.gridRow)) === "6",
      "Six-week month uses correct date positions",
    );
    const march = f.locator('[data-month-date="2025-03-01"]');
    await march.focus();
    await p.keyboard.press("ArrowLeft");
    check(
      (await f
        .getByLabel("Choose anomaly date", { exact: true })
        .inputValue()) === "2025-02-28" &&
        (await f
          .getByLabel("Explore anomaly month", { exact: true })
          .inputValue()) === "2",
      "Month keyboard navigation crosses month boundary",
    );
    await f
      .getByLabel("Explore anomaly month", { exact: true })
      .selectOption("3");
    await fit("2025 six-week Calendar");
    await f
      .getByRole("button", { name: "Reset anomaly exploration", exact: true })
      .click();
    await f.locator('[data-calendar-date="2026-10-25"]').waitFor();
    await summary();
    for (const mode of ["Calendar", "Date inspector"]) {
      await f.getByRole("button", { name: mode, exact: true }).click();
      await f
        .locator(".figure-tools>details")
        .nth(1)
        .locator("summary")
        .click();
      check(
        (await f.locator(".anomaly-guide>section").count()) === 3,
        "Three-column reading guide",
      );
      check(
        !(await f.locator(".anomaly-guide").innerText()).includes(
          "[object Object]",
        ),
        "Structured period metadata is human-readable",
      );
      const axe = await new AxeBuilder({ page: p })
        .include("#V13")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      check(
        axe.violations.length === 0,
        "WCAG axe: " + axe.violations.map((v) => v.id).join(","),
      );
      await f
        .locator(".figure-tools>details")
        .nth(1)
        .locator("summary")
        .click();
    }
    await f.locator(".figure-tools>details").first().locator("summary").click();
    const complete = p.waitForEvent("download");
    await f
      .getByRole("button", { name: "Download complete evidence", exact: true })
      .click();
    const completeFile = await complete,
      json = JSON.parse(await readFile(await completeFile.path(), "utf8"));
    assert.deepEqual(json.network_evidence, network);
    assert.deepEqual(json.loaded_year_evidence, shards[2026]);
    checks.push("Complete source evidence unchanged at full precision");
    const hours = p.waitForEvent("download");
    await f
      .getByRole("button", {
        name: "Download unusual-hour extract",
        exact: true,
      })
      .click();
    const hourFile = await hours,
      hourJSON = JSON.parse(await readFile(await hourFile.path(), "utf8"));
    assert.deepEqual(hourJSON.rows, decode(network, "top_sensor_hours"));
    check(
      hourJSON.rows.length === 40 && hourJSON.scope.includes("not complete"),
      "Truncated unusual-hour evidence preserved and scoped",
    );
    const selection = p.waitForEvent("download");
    await f
      .getByRole("button", { name: "Download this selection", exact: true })
      .click();
    const selected = await selection,
      sel = JSON.parse(await readFile(await selected.path(), "utf8"));
    check(
      sel.location_rows.length === 26 && sel.calendar.length === 357,
      "Selection retains full date evidence and annual calendar",
    );
    await f.locator(".figure-tools>details").first().locator("summary").click();
    await p.goto(base + "?anomalyView=inspector#extraordinary");
    await f.locator("[data-inspector-id]").first().waitFor();
    check(
      (await f
        .getByRole("button", { name: "Date inspector", exact: true })
        .getAttribute("aria-pressed")) === "true",
      "Direct review URL opens Date inspector",
    );
    await exactInspector();
    await fit("direct inspector review link");
    await c.close();
  }
  check(errors.length === 0, "No browser errors");
  check(external.length === 0, "No external runtime requests");
  console.log(
    JSON.stringify(
      { checks: checks.length, layouts: layouts.length, errors, external },
      null,
      2,
    ),
  );
  await writeFile(
    "test-results/anomaly/report.json",
    JSON.stringify(
      { checks: checks.length, layouts, errors, external },
      null,
      2,
    ) + "\n",
  );
} finally {
  await b.close();
}
