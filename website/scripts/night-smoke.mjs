import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const base = "http://127.0.0.1:4173/melbourne-in-motion/",
  manifest = JSON.parse(await readFile("public/data/v1/manifest.json", "utf8")),
  source = JSON.parse(
    await readFile(
      "public/data/v1/" + manifest.assets.find((a) => a.id === "night").path,
      "utf8",
    ),
  );
const decode = (k) =>
    source.tables[k].rows.map((r) =>
      Object.fromEntries(source.tables[k].columns.map((c, i) => [c, r[i]])),
    ),
  windows = [
    ["20–06", "8 PM – 6 AM"],
    ["18–06", "6 PM – 6 AM"],
    ["22–04", "10 PM – 4 AM"],
  ],
  checks = [],
  layouts = [],
  errors = [],
  external = [];
const check = (ok, label) => {
  assert(ok, label);
  checks.push(label);
};
const b = await chromium.launch({ channel: "chrome", headless: true });
await mkdir("test-results/night", { recursive: true });
try {
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [820, 1180],
    [390, 844],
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
      if (
        ![base, "blob:", "data:"].some((prefix) => r.url().startsWith(prefix))
      )
        external.push(r.url());
    });
    await p.goto(base + "#night");
    await p.locator("#V09 [data-year]").first().waitFor();
    const rates = p.locator("#V08"),
      shares = p.locator("#V09");
    await p
      .locator("#night")
      .evaluate((el) =>
        el.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    await p.screenshot({ path: `test-results/night/${width}-opening.png` });

    check(
      (await p.locator("#night .figure").count()) === 2,
      "Both Chapter 05 primary visualizations retained",
    );
    check(
      (await p.locator("#night .night-opening aside strong").innerText()) ===
        "1.83×",
      "Saved median-location chapter headline",
    );
    async function fit(id, state) {
      const f = p.locator("#" + id);
      await f.evaluate((el) =>
        el.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      await p.waitForTimeout(80);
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
      check(!r.overflow, `${width} ${id} ${state} no horizontal overflow`);
      if (width >= 1024) {
        check(
          r.top >= 67 && r.bottom <= height + 1,
          `${width} ${id} ${state} viewport fit`,
        );
        check(
          r.rail[1] <= r.rail[0] + 3,
          `${width} ${id} ${state} no rail overflow`,
        );
        check(
          r.visual[1] <= r.visual[0] + 3,
          `${width} ${id} ${state} no visual overflow`,
        );
      }
      const disclosure = await f.locator(".figure-tools").evaluate((el) => {
        const b = el.getBoundingClientRect(),
          rs = [...el.querySelectorAll(":scope>details")].map((n) =>
            n.getBoundingClientRect(),
          );
        return {
          parent: b.width,
          left: Math.abs(rs[0].left - b.left),
          right: Math.abs(rs[1].right - b.right),
          equal: Math.abs(rs[0].width - rs[1].width),
          sum: rs[0].width + rs[1].width,
        };
      });
      check(
        disclosure.left < 1 && disclosure.right < 1 && disclosure.equal < 1,
        "Supporting sections fill available width equally",
      );
      if (width >= 1024)
        check(
          disclosure.sum >= disclosure.parent - 21,
          "Two-column supporting sections span full desktop row",
        );
      layouts.push({ width, height, id, state, ...r });
    }
    async function exactRates(def = "20–06", year = 2025, id = 0) {
      const table = decode(id ? "location_nights" : "night_of_week").filter(
        (r) =>
          r.definition === def &&
          r.year === year &&
          (!id || r.sensor_id === id),
      );
      const dom = await rates
        .locator("[data-night]")
        .evaluateAll((es) =>
          es.map((e) => ({ dow: +e.dataset.night, rate: +e.dataset.rate })),
        );
      check(dom.length === 7, "Seven full evening weekdays");
      for (const r of table)
        check(
          dom.find((v) => v.dow === r.night_dow).rate ===
            r[id ? "rate" : "mean_location_rate"],
          "Every bar keeps frozen rate",
        );
      const v = (dow) =>
          table.find((r) => r.night_dow === dow)[
            id ? "rate" : "mean_location_rate"
          ],
        ratio = (v(5) + v(6)) / 2 / ((v(1) + v(2) + v(3) + v(4)) / 4);
      check(
        Math.abs(
          Number(
            await rates
              .locator("[data-night-ratio]")
              .getAttribute("data-night-ratio"),
          ) - ratio,
        ) < 1e-12,
        "Ratio uses displayed equal-evening rates",
      );
      const explanation = rates.locator(".night-ratio-explainer");
      const text = await explanation.innerText();
      check(
        (await explanation.getAttribute("data-ratio-scope")) ===
          (id ? "location" : "network"),
        "Aggregation explanation follows location scope",
      );
      check(
        text.includes("median of 10 location ratios (2025, 8 PM–6 AM)") &&
          text.includes(String(year)) &&
          text.includes(windows.find((d) => d[0] === def)[1]),
        "Fixed median and changing year/window distinguished",
      );
      const max = Math.max(
        ...table.map((r) => r[id ? "rate" : "mean_location_rate"]),
      );
      check(
        (await rates
          .locator("[data-leading-night]")
          .getAttribute("data-leading-night")) ===
          table
            .filter((r) => r[id ? "rate" : "mean_location_rate"] === max)
            .map((r) => r.night_dow)
            .join(","),
        "Dynamic busiest night retains ties",
      );
    }
    async function exactShares(def = "all", year = 2026) {
      const expected = decode("shares").filter(
          (r) => def === "all" || r.definition === def,
        ),
        points = await shares.locator("circle[data-year]").evaluateAll((es) =>
          es.map((e) => ({
            definition: e.dataset.definition,
            year: +e.dataset.year,
            percent: +e.dataset.percent,
          })),
        );
      check(
        points.length === expected.length,
        "All saved share points retained",
      );
      for (const r of expected)
        check(
          points.some(
            (p) =>
              p.definition === r.definition &&
              p.year === r.year &&
              p.percent === r.mean_location_night_share * 100,
          ),
          "Every share is exact original percentage",
        );
      const summaries = await shares
        .locator("[data-summary-definition]")
        .evaluateAll((es) =>
          es.map((e) => ({
            definition: e.dataset.summaryDefinition,
            value: +e.dataset.summaryPercent,
          })),
        );
      for (const r of expected.filter((r) => r.year === year))
        check(
          summaries.some(
            (s) =>
              s.definition === r.definition &&
              s.value === r.mean_location_night_share * 100,
          ),
          "Year insight matches saved share",
        );
      const colorProof = await shares.evaluate((el) =>
        [...el.querySelectorAll("[data-share-series]")].map((g) => {
          const id = g.dataset.shareSeries,
            stroke = getComputedStyle(g.querySelector("path")).stroke,
            point = getComputedStyle(g.querySelector("circle")).fill,
            summary = el.querySelector(`[data-summary-definition="${id}"]`),
            legend = [...el.querySelectorAll(".night-share-legend span")].find(
              (s) =>
                s.textContent ===
                summary.parentElement.querySelector("span").textContent,
            );
          return {
            stroke,
            consistent:
              stroke === point &&
              stroke === getComputedStyle(summary).color &&
              stroke ===
                getComputedStyle(summary.parentElement).borderLeftColor &&
              stroke ===
                getComputedStyle(legend.querySelector("i")).backgroundColor,
          };
        }),
      );
      check(
        colorProof.every((r) => r.consistent) &&
          new Set(colorProof.map((r) => r.stroke)).size === colorProof.length,
        "Series colors match points, legends and summaries and remain distinct",
      );
      check(
        !(await shares.locator("svg").textContent()).includes("2,02"),
        "Years never use comma formatting",
      );
      check(
        (await shares.locator(".night-partial-label").textContent()) ===
          "partial",
        "2026 partial label directly on chart",
      );
      check(
        (await shares.locator('[data-period="legacy-transition"]').count()) ===
          summaries.length,
        "Separate legacy paths",
      );
      check(
        (await shares.locator('[data-period="modern"]').count()) ===
          summaries.length,
        "Separate modern paths",
      );
    }
    await exactRates();
    await exactShares();
    for (const id of ["V08", "V09"]) {
      await fit(id, "default");
      await p.screenshot({
        path: `test-results/night/${width}-${id}-viewport.png`,
      });
      await p
        .locator("#" + id)
        .screenshot({ path: `test-results/night/${width}-${id}-figure.png` });
    }
    for (const f of [rates, shares]) {
      check(
        (await f.locator(".figure-tools>details").count()) === 2,
        "Two supporting sections",
      );
      check(
        (await f.locator(".figure-tools>details[open]").count()) === 0,
        "Supporting sections collapsed by default",
      );
    }
    const sat = rates.locator('[data-night="6"]');
    await sat.hover();
    check(
      (await rates.locator(".night-insight h4").innerText()).startsWith(
        "Saturday",
      ),
      "Hover previews selected night",
    );
    await sat.click();
    await p.mouse.move(0, 0);
    check(
      (await sat.getAttribute("aria-pressed")) === "true",
      "Click holds a night",
    );
    check(
      (
        await rates.locator(".night-timeline").getAttribute("aria-label")
      ).includes("Saturday night"),
      "Timeline follows selected evening",
    );
    await sat.focus();
    await p.keyboard.press("Home");
    check(
      (await rates.getByLabel("Evening", { exact: true }).inputValue()) === "1",
      "Keyboard Home selects Monday",
    );
    await p.keyboard.press("End");
    check(
      (await rates.getByLabel("Evening", { exact: true }).inputValue()) === "7",
      "Keyboard End selects Sunday",
    );
    check(
      (await rates.locator(".night-timeline").innerText()).includes(
        "Monday morning",
      ),
      "Sunday night crosses into Monday",
    );
    await p.keyboard.press("ArrowUp");
    check(
      (await rates.getByLabel("Evening", { exact: true }).inputValue()) === "6",
      "Keyboard arrow holds preceding evening",
    );
    for (const [def, label] of windows) {
      await rates.getByRole("button", { name: label, exact: true }).click();
      await exactRates(def);
      check(
        (await rates.locator(".night-timeline small").innerText()).includes(
          String(def === "18–06" ? 12 : def === "22–04" ? 6 : 10),
        ),
        "Timeline retains correct duration",
      );
    }
    await rates.getByLabel("Year", { exact: true }).selectOption("2026");
    await exactRates("22–04", 2026);
    await fit("V08", "alternative window partial year");
    if (width === 1280) {
      for (const y of [2021, 2022, 2023, 2024, 2025]) {
        await rates.getByLabel("Year", { exact: true }).selectOption(String(y));
        await exactRates("22–04", y);
      }
      for (const id of [
        ...new Set(decode("location_nights").map((r) => r.sensor_id)),
      ]) {
        await rates
          .getByLabel("Explore a location", { exact: true })
          .selectOption(String(id));
        await exactRates("22–04", 2025, id);
      }
    }
    await rates
      .getByRole("button", { name: "Reset night exploration", exact: true })
      .click();
    await exactRates();
    check(
      (await rates.getByLabel("Year", { exact: true }).inputValue()) === "2025",
      "Rate reset year",
    );
    check(
      (await rates
        .getByLabel("Explore a location", { exact: true })
        .inputValue()) === "0",
      "Rate reset locations",
    );
    const opts = await rates
      .getByLabel("Explore a location", { exact: true })
      .locator("option")
      .evaluateAll((es) =>
        es
          .filter((e) => e.value !== "0")
          .map((e) => ({ id: e.value, text: e.textContent })),
      );
    const longest = opts.sort((a, b) => b.text.length - a.text.length)[0];
    await rates
      .getByLabel("Explore a location", { exact: true })
      .selectOption(longest.id);
    await exactRates("20–06", 2025, +longest.id);
    await fit("V08", "longest location");
    await rates.screenshot({
      path: `test-results/night/${width}-V08-location.png`,
    });
    for (const [def, label] of windows) {
      await shares.getByRole("button", { name: label, exact: true }).click();
      await exactShares(def);
      await shares.getByLabel("Explore a share year").fill("2024");
      await exactShares(def, 2024);
      await fit("V09", def);
      await shares.getByLabel("Explore a share year").fill("2026");
    }
    await shares
      .getByRole("button", { name: "Compare all windows", exact: true })
      .click();
    await exactShares();
    const slider = shares.getByRole("slider", {
      name: "Explore nighttime share by year",
      exact: true,
    });
    await slider.focus();
    await slider.press("Home");
    await exactShares("all", 2021);
    await slider.press("ArrowRight");
    await exactShares("all", 2022);
    await slider.press("End");
    await exactShares();
    await shares
      .locator('circle[data-definition="20–06"][data-year="2024"]')
      .click();
    await p.mouse.move(0, 0);
    check(
      (await shares.getByLabel("Explore a share year").inputValue()) === "2024",
      "Click year updates shared year state",
    );
    await exactShares("all", 2024);
    await shares
      .getByRole("button", { name: "Reset share exploration", exact: true })
      .click();
    await exactShares();
    for (const f of [rates, shares]) {
      await f
        .locator(".figure-tools>details")
        .nth(1)
        .locator("summary")
        .click();
      check(
        (await f.locator(".night-guide>section").count()) === 3,
        "Three-column editorial guide",
      );
      check(
        !(await f.locator(".night-guide").innerText()).includes(
          "[object Object]",
        ),
        "Human-readable metadata",
      );
      const axe = await new AxeBuilder({ page: p })
        .include("#" + (await f.getAttribute("id")))
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      check(
        axe.violations.length === 0,
        "No WCAG axe violations: " + axe.violations.map((v) => v.id).join(","),
      );
      await f
        .locator(".figure-tools>details")
        .nth(1)
        .locator("summary")
        .click();
      await f
        .locator(".figure-tools>details")
        .first()
        .locator("summary")
        .click();
      const event = p.waitForEvent("download");
      await f
        .getByRole("button", {
          name: "Download complete evidence",
          exact: true,
        })
        .click();
      const download = await event;
      const json = JSON.parse(await readFile(await download.path(), "utf8"));
      assert.deepEqual(json, source);
      checks.push(
        "Full-precision complete evidence download equals frozen source",
      );
      const selected = p.waitForEvent("download");
      await f
        .getByRole("button", { name: "Download this selection", exact: true })
        .click();
      const part = await selected;
      const obj = JSON.parse(await readFile(await part.path(), "utf8"));
      check(
        obj.rows.length === ((await f.getAttribute("id")) === "V08" ? 7 : 18),
        "Selection download preserves all rows",
      );
      await f
        .locator(".figure-tools>details")
        .first()
        .locator("summary")
        .click();
    }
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
    "test-results/night/report.json",
    JSON.stringify(
      { checks: checks.length, layouts, errors, external },
      null,
      2,
    ) + "\n",
  );
} finally {
  await b.close();
}
