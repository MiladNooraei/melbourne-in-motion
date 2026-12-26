import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir } from "node:fs/promises";
const base = "http://127.0.0.1:4173/melbourne-in-motion/",
  manifest = JSON.parse(await readFile("public/data/v1/manifest.json", "utf8"));
const load = async (id) =>
  JSON.parse(
    await readFile(
      "public/data/v1/" + manifest.assets.find((a) => a.id === id).path,
      "utf8",
    ),
  );
const profile = await load("rhythm-locations"),
  dist = await load("distributions"),
  history = await load("history"),
  summary = JSON.parse(
    await readFile("public/data/rhythms/variability-summary.json", "utf8"),
  );
const decode = (a, k) =>
    a.tables[k].rows.map((r) =>
      Object.fromEntries(a.tables[k].columns.map((c, i) => [c, r[i]])),
    ),
  hourly = decode(profile, "hourly"),
  hist = decode(dist, "histograms"),
  exposures = decode(dist, "exposures"),
  stats = summary.rows.map((r) =>
    Object.fromEntries(summary.columns.map((c, i) => [c, r[i]])),
  );
const browser = await chromium.launch({ channel: "chrome", headless: true }),
  checks = [],
  layouts = [],
  errors = [],
  external = [];
const check = (ok, label) => {
  assert(ok, label);
  checks.push(label);
};
await mkdir("test-results/rhythms", { recursive: true });
try {
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [820, 1180],
    [390, 844],
  ]) {
    const context = await browser.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
        hasTouch: width < 1024,
        acceptDownloads: true,
      }),
      p = await context.newPage();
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
    await p.goto(base + "#rhythms");
    await p
      .locator("#V07 .rhythm-facet-title span")
      .filter({ hasText: "Median" })
      .first()
      .waitFor();
    const line = p.locator("#V06"),
      spread = p.locator("#V07");
    async function fit(id, state) {
      const f = p.locator("#" + id);
      await f.evaluate((el) =>
        el.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      await p.waitForTimeout(150);
      const r = await f.evaluate((el) => {
        const f = el.getBoundingClientRect(),
          rail = el.querySelector(".figure-rail"),
          v = el.querySelector(".figure-visual");
        return {
          top: f.top,
          bottom: f.bottom,
          rail: [rail.clientHeight, rail.scrollHeight],
          visual: [v.clientHeight, v.scrollHeight],
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      });
      check(
        !r.overflow,
        `${width} ${id} ${state}: no horizontal page overflow`,
      );
      if (width >= 1024) {
        check(
          r.top >= 67 && r.bottom <= height + 1,
          `${width} ${id} ${state}: full frame fits below sticky nav`,
        );
        check(
          r.rail[1] <= r.rail[0] + 3,
          `${width} ${id} ${state}: readable controls fit`,
        );
        check(
          r.visual[1] <= r.visual[0] + 3,
          `${width} ${id} ${state}: chart/legend/axes not clipped`,
        );
      }
      layouts.push({ width, height, id, state, ...r });
    }
    async function exactProfiles(
      ids,
      weekend,
      field = "profile_percent",
      annual = false,
    ) {
      const data = annual ? decode(history, "local_indices") : hourly,
        pts = await line.locator("[data-profile-point]").evaluateAll((es) =>
          es.map((e) => ({
            id: +e.dataset.profilePoint,
            time: +e.dataset.time,
            value: +e.dataset.value,
          })),
        );
      check(
        pts.length === ids.length * (annual ? 6 : 24),
        "Every expected hourly/annual point remains present",
      );
      for (const pt of pts) {
        const r = data.find(
          (r) =>
            r.sensor_id === pt.id &&
            (annual
              ? r.year === pt.time
              : r.hour === pt.time && r.is_weekend === weekend),
        );
        assert.equal(pt.value, r[field]);
        checks.push("Rendered point equals exact frozen evidence");
      }
      if (!annual)
        for (const id of ids) {
          const rows = data.filter(
              (r) => r.sensor_id === id && r.is_weekend === weekend,
            ),
            peak = Math.max(...rows.map((r) => r[field])),
            times = rows
              .filter((r) => r[field] === peak)
              .map((r) => String(r.hour).padStart(2, "0") + ":00"),
            legend = await line.locator(".rhythm-peak-legend").innerText();
          check(
            times.every((t) => legend.includes(t)),
            "Dynamic peaks use actual selected-location values",
          );
        }
    }
    async function exactBins(ids, weekend) {
      const bs = await spread
        .locator("[data-hist-location]")
        .evaluateAll((es) =>
          es.map((e) => ({
            id: +e.dataset.histLocation,
            bin: +e.dataset.bin,
            count: +e.dataset.days,
            percent: +e.dataset.percent,
            start: +e.dataset.binStart,
            end: +e.dataset.binEnd,
          })),
        );
      check(
        bs.length === ids.length * 40,
        "All 40 original bins per selected location retained",
      );
      for (const b of bs) {
        const r = hist.find(
            (r) =>
              r.sensor_id === b.id &&
              r.is_weekend === weekend &&
              r.bin_index === b.bin,
          ),
          e = exposures.find(
            (e) => e.sensor_id === b.id && e.is_weekend === weekend,
          );
        assert.equal(b.count, r.days);
        assert.equal(b.percent, (r.days / e.eligible_days) * 100);
        assert.equal(b.start, dist.parameters.bin_edges[b.bin]);
        assert.equal(b.end, dist.parameters.bin_edges[b.bin + 1]);
        checks.push(
          "Histogram count, bounds and percentage preserve frozen denominator",
        );
      }
      check(
        (await spread.locator("[data-annual-reference]").count()) ===
          ids.length,
        "Each location has a 1× annual-mean reference",
      );
      check(
        (await spread.locator(".rhythm-facet-title").allTextContents()).every(
          (t) => t.includes("Median") && t.includes("Typical spread (IQR)"),
        ),
        "Exact median and IQR are labelled for every location",
      );
    }
    check(
      (await p.locator(".rhythms-opening").innerText()).includes(
        "9 hours apart.",
      ),
      "Chapter finding is the source-derived nine-hour weekday peak contrast",
    );
    check(
      !/12\.7|14\.8/.test(await p.locator(".rhythms-opening").innerText()),
      "Repeated historical percentages removed from introduction",
    );
    for (const f of [line, spread]) {
      check(
        (await f.locator(".figure-tools > details").count()) === 2,
        "Two supporting sections only",
      );
      check(
        (await f.locator(".figure-tools > details[open]").count()) === 0,
        "Supporting sections collapsed on entry",
      );
    }
    await exactProfiles([3, 9], false);
    await exactBins([3, 9], false);
    await fit("V06", "default");
    await p.screenshot({ path: `test-results/rhythms/${width}-V06-final.png` });
    await fit("V07", "default");
    await p.screenshot({ path: `test-results/rhythms/${width}-V07-final.png` });
    const zoom = spread.getByRole("button", {
      name: "Zoom to data",
      exact: true,
    });
    check(
      (await zoom.getAttribute("aria-pressed")) === "false",
      "Full range default",
    );
    await zoom.click();
    const proof = await spread.locator(".rhythm-hist-panels").evaluate((el) => {
      const max = Number(el.dataset.rangeMax);
      return {
        max,
        shared: [...el.querySelectorAll("svg")].every(
          (s) => Number(s.dataset.xMax) === max,
        ),
        covered: [...el.querySelectorAll("[data-days]")]
          .filter((g) => Number(g.dataset.days) > 0)
          .every((g) => Number(g.dataset.binEnd) <= max),
      };
    });
    check(
      proof.max < 3.4 && proof.shared && proof.covered,
      "Shared zoom retains every occupied bin",
    );
    await exactBins([3, 9], false);
    await fit("V07", "zoom to data");
    await p.screenshot({ path: `test-results/rhythms/${width}-V07-zoom.png` });
    const held = spread.locator('[data-hist-location="3"][data-bin="0"]');
    await held.focus();
    await held.press("End");
    await p.waitForTimeout(60);
    check(
      (await spread
        .locator(".rhythm-hist-panels")
        .getAttribute("data-range-max")) === "3.4",
      "Held empty tail stays visible via keyboard",
    );
    await p.keyboard.press("Home");
    await spread
      .getByRole("button", { name: "Reset comparisons", exact: true })
      .click();
    check(
      (await zoom.getAttribute("aria-pressed")) === "false",
      "Reset restores full range",
    );
    await line
      .getByRole("button", { name: "Movements per hour", exact: true })
      .click();
    await exactProfiles([3, 9], false, "movements_per_hour");
    check(
      (await line.locator(".rhythm-profile-insight").innerText()).includes(
        "higher daily share need not mean",
      ),
      "Measurement explanation distinguishes share from rate",
    );
    await spread.getByRole("button", { name: "Weekends", exact: true }).click();
    check(
      (await line
        .getByRole("button", { name: "Weekends", exact: true })
        .getAttribute("aria-pressed")) === "true",
      "Day type synchronizes from V07 to V06",
    );
    await exactProfiles([3, 9], true, "movements_per_hour");
    await exactBins([3, 9], true);
    await fit("V06", "weekend rates");
    await fit("V07", "weekends");
    await spread
      .getByRole("button", { name: "Number of observed days", exact: true })
      .click();
    check(
      (await spread.locator(".rhythm-distribution-key").innerText()).startsWith(
        "Number of observed days",
      ),
      "Count frequency mode remains available",
    );
    check(
      (await line
        .getByRole("button", { name: "Movements per hour", exact: true })
        .getAttribute("aria-pressed")) === "true",
      "Visualization-specific units remain independent",
    );
    await line
      .getByRole("button", { name: "Add location", exact: true })
      .click();
    check(
      (await line.getByLabel("V06 location 3").inputValue()) === "41" &&
        (await spread.getByLabel("V07 location 3").inputValue()) === "41",
      "Add-location synchronizes both views",
    );
    check(
      await line
        .getByRole("button", { name: "Add location", exact: true })
        .isDisabled(),
      "Comparison capped at three locations",
    );
    await exactProfiles([3, 9, 41], true, "movements_per_hour");
    await exactBins([3, 9, 41], true);
    await fit("V06", "three");
    await fit("V07", "three");
    const colors = await line
      .locator(".rhythm-location-control")
      .evaluateAll((es) => es.map((e) => getComputedStyle(e).borderLeftColor));
    assert.deepEqual(
      colors,
      await spread
        .locator(".rhythm-location-control")
        .evaluateAll((es) =>
          es.map((e) => getComputedStyle(e).borderLeftColor),
        ),
    );
    checks.push("Selected location colors match across both views");
    await line.getByLabel("V06 location 3").selectOption("117");
    check(
      (await spread.getByLabel("V07 location 3").inputValue()) === "117",
      "Replacing a location synchronizes both views",
    );
    const labels = await line
      .locator(".rhythm-location-name")
      .evaluateAll((es) =>
        es.map((e) => ({
          text: e.textContent,
          h: e.clientHeight,
          scroll: e.scrollHeight,
          ws: getComputedStyle(e).whiteSpace,
        })),
      );
    check(
      labels.every((e) => e.h + 1 >= e.scroll && e.ws === "normal"),
      "Full selected names wrap instead of ellipsis/truncation",
    );
    await fit("V06", "long name");
    await fit("V07", "long name");
    await line
      .getByRole("button", { name: "Through the years", exact: true })
      .click();
    await exactProfiles([3, 9], true, "index_2021_100", true);
    check(
      (await line.locator(".rhythm-unavailable").innerText()).includes(
        "114 Flinders",
      ),
      "Ineligible annual history disclosed without substitution",
    );
    check(
      (await spread.getByLabel("V07 location 3").inputValue()) === "117",
      "Annual eligibility never removes a valid daily-distribution location",
    );
    check(
      await line
        .getByRole("button", { name: "Weekdays", exact: true })
        .isDisabled(),
      "Annual context cannot imply a weekday-specific index",
    );
    await exactBins([3, 9, 117], true);
    await fit("V06", "annual with unavailable location");
    await line.getByLabel("Explore a year").fill("2021");
    await line.locator(".rhythm-profile-canvas svg").focus();
    await p.keyboard.press("ArrowRight");
    check(
      (await line.getByLabel("Explore a year").inputValue()) === "2022",
      "Annual keyboard inspection retained",
    );
    await line
      .getByRole("button", { name: "Daily rhythms", exact: true })
      .click();
    await line.getByLabel("Explore the time").fill("7");
    await line.locator(".rhythm-profile-canvas svg").focus();
    await p.keyboard.press("ArrowRight");
    check(
      (await line.getByLabel("Explore the time").inputValue()) === "8",
      "Hourly keyboard selection follows 24-hour time",
    );
    const chart = line.locator(".rhythm-profile-canvas svg"),
      r = await chart.boundingBox();
    if (width < 1024) {
      await chart.tap({ position: { x: r.width * 0.62, y: r.height * 0.4 } });
    } else {
      await p.mouse.move(r.x + r.width * 0.7, r.y + r.height * 0.5);
      check(
        (await line.locator(".rhythm-hover-strip strong").innerText()) !==
          "08:00–09:00",
        "Hover previews a real hour",
      );
      await chart.click({ position: { x: r.width * 0.62, y: r.height * 0.4 } });
    }
    check(
      (await line.getByLabel("Explore the time").inputValue()) !== "8",
      "Click/touch holds the selected hour",
    );
    await spread
      .getByRole("button", { name: "Reset comparisons", exact: true })
      .click();
    check(
      (await line.getByLabel("V06 location 1").inputValue()) === "3" &&
        (await line.getByLabel("V06 location 2").inputValue()) === "9",
      "Reset restores default comparisons",
    );
    check(
      (await line
        .getByRole("button", { name: "Daily activity share", exact: true })
        .getAttribute("aria-pressed")) === "true" &&
        (await spread
          .getByRole("button", {
            name: "Percentage of observed days",
            exact: true,
          })
          .getAttribute("aria-pressed")) === "true",
      "Reset restores independent units and day-type defaults",
    );
    await spread
      .locator('[data-hist-location="9"][data-bin="14"] .rhythm-bin-hit')
      .hover();
    await spread
      .getByRole("button", { name: "Reset comparisons", exact: true })
      .focus();
    await p.keyboard.press("Enter");
    const activeBins = await spread
      .locator('[data-active-bin="true"]')
      .evaluateAll((es) =>
        es.map((e) => ({
          id: +e.dataset.histLocation,
          bin: +e.dataset.bin,
          opacity: e
            .querySelector('rect[pointer-events="none"]')
            .getAttribute("opacity"),
        })),
      );
    assert.deepEqual(activeBins, [{ id: 3, bin: 11, opacity: "1" }]);
    checks.push(
      "Keyboard reset clears lingering hover and synchronizes the actual highlighted bar with the insight",
    );
    const cell = spread.locator('[data-hist-location="9"][data-bin="13"]');
    await cell.focus();
    await p.keyboard.press("ArrowRight");
    check(
      (await spread
        .locator('[data-hist-location="9"][data-bin="14"]')
        .getAttribute("aria-pressed")) === "true",
      "Bin keyboard navigation holds actual bins",
    );
    await p.keyboard.press("ArrowUp");
    check(
      (await spread
        .locator('[data-hist-location="3"][data-bin="14"]')
        .getAttribute("aria-pressed")) === "true",
      "Bin keyboard navigation moves between locations",
    );
    await line
      .getByRole("button", { name: "Remove Melbourne Central", exact: true })
      .click();
    check(
      (await line.getByLabel("V06 location 1").inputValue()) === "9" &&
        (await spread.getByLabel("V07 location 1").inputValue()) === "9",
      "Removal synchronizes while preserving at least one location",
    );
    await p.waitForFunction(
      () =>
        document.querySelector('#V06 select[aria-label="V06 location 1"]') ===
        document.activeElement,
      undefined,
      { timeout: 1000 },
    );
    check(
      await line
        .getByLabel("V06 location 1")
        .evaluate((e) => e === document.activeElement),
      "Keyboard focus restored after removal",
    );
    check(
      (await line
        .locator(".rhythm-location-control")
        .first()
        .evaluate((e) => getComputedStyle(e).borderLeftColor)) === colors[1],
      "Retained location keeps its original color",
    );
    await line
      .getByRole("button", { name: "Reset comparisons", exact: true })
      .click();
    for (const f of [line, spread]) {
      await f.getByText("View data & download", { exact: true }).click();
      const event = p.waitForEvent("download");
      await f
        .getByRole("button", { name: "Download this selection", exact: true })
        .click();
      const download = await event,
        data = JSON.parse(await readFile(await download.path(), "utf8"));
      if (f === line) {
        check(
          data.rows.length === 48,
          "Profile download includes both complete selected profiles",
        );
        for (const row of data.rows) {
          const src = hourly.find(
            (r) =>
              r.sensor_id === row.sensor_id &&
              r.is_weekend === row.is_weekend &&
              r.hour === row.hour,
          );
          for (const field of profile.tables.hourly.columns)
            assert.equal(row[field], src[field]);
          checks.push("Profile download retains original full precision");
        }
      } else {
        check(
          data.rows.length === 80,
          "Histogram download retains all original selected bins",
        );
        assert.deepEqual(data.bin_edges, dist.parameters.bin_edges);
        for (const row of data.rows) {
          const src = hist.find(
            (r) =>
              r.sensor_id === row.sensor_id &&
              r.is_weekend === row.is_weekend &&
              r.bin_index === row.bin_index,
          );
          for (const k of dist.tables.histograms.columns)
            assert.equal(row[k], src[k]);
          checks.push("Histogram download preserves original counts and edges");
        }
        for (const row of data.exact_daily_summaries) {
          const src = stats.find(
            (r) =>
              r.sensor_id === row.sensor_id && r.is_weekend === row.is_weekend,
          );
          assert.deepEqual(row, src);
          checks.push(
            "Quantile download preserves full unbinned summary precision",
          );
        }
      }
      await f.getByText("View data & download", { exact: true }).click();
      await f.getByText("How to read this chart", { exact: true }).click();
      const text = await f.locator(".rhythm-guide-grid").innerText();
      check(
        text.includes("Melbourne local time") && !text.includes('"start"'),
        "Guide has readable dates and definitions",
      );
      const a = await new AxeBuilder({ page: p })
        .include("#" + (await f.getAttribute("id")))
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      check(
        a.violations.length === 0,
        `Chart/expanded guide accessibility ${JSON.stringify(a.violations)}`,
      );
      await f.getByText("How to read this chart", { exact: true }).click();
    }
    await line.getByLabel("V06 location 1").selectOption("117");
    await line.getByLabel("V06 location 2").selectOption("143");
    await line
      .getByRole("button", { name: "Through the years", exact: true })
      .click();
    check(
      (await line.locator("[data-profile-point]").count()) === 0 &&
        (await line.locator(".figure-visual").innerText()).includes(
          "No annual histories",
        ),
      "Unsupported annual-only comparison has honest empty state",
    );
    await exactBins([117, 143], false);
    if (width === 1280 || width === 390) {
      await line
        .getByRole("button", { name: "Reset comparisons", exact: true })
        .click();
      await line
        .getByRole("button", { name: "Add location", exact: true })
        .click();
      const longest = await line
        .getByLabel("V06 location 1")
        .locator("option")
        .evaluateAll((es) =>
          es
            .map((e) => ({ id: +e.value, name: e.textContent }))
            .filter((e) => ![3, 9, 41].includes(e.id))
            .sort((a, b) => b.name.length - a.name.length)
            .slice(0, 3),
        );
      for (let i = 0; i < 3; i++)
        await line
          .getByLabel(`V06 location ${i + 1}`)
          .selectOption(String(longest[i].id));
      for (const id of ["V06", "V07"]) {
        await fit(id, "three longest location names");
        await p.screenshot({
          path: `test-results/rhythms/${width}-${id}-longest-names.png`,
        });
      }
    }
    await context.close();
  }
  check(errors.length === 0, `No console/page errors: ${errors}`);
  check(external.length === 0, "No external runtime requests");
  const failing = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });
  await failing.route("**/data/rhythms/variability-summary.json", (r) =>
    r.fulfill({ status: 503, body: "temporarily unavailable" }),
  );
  const p = await failing.newPage();
  await p.goto(base + "#rhythms");
  await p
    .locator("#V07")
    .getByRole("button", { name: "Retry summaries", exact: true })
    .waitFor();
  check(
    (await p.locator("#V07 [data-hist-location]").count()) === 80,
    "Summary failure retains validated histograms without invented quantiles",
  );
  check(
    (await p.locator("#V07 .rhythm-facet-title").first().innerText()).includes(
      "Exact summaries unavailable",
    ),
    "Unavailable summaries explicitly labelled",
  );
  await failing.unroute("**/data/rhythms/variability-summary.json");
  await p.getByRole("button", { name: "Retry summaries", exact: true }).click();
  await p
    .locator("#V07 .rhythm-facet-title span")
    .filter({ hasText: "Median" })
    .first()
    .waitFor();
  checks.push("Summary retry restores exact values");
  await failing.close();
  await writeFile(
    "test-results/rhythms/report.json",
    JSON.stringify(
      {
        checks: checks.length,
        layouts: layouts.length,
        errors,
        external,
        results: layouts,
        summaryFallback: true,
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify(
      {
        checks: checks.length,
        layouts: layouts.length,
        errors,
        external,
        summaryFallback: true,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
