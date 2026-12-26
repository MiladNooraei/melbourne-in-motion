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
  source = await load("commercial"),
  geo = await load("locations"),
  industry = await load("industry-detail"),
  decode = (a, k) =>
    a.tables[k].rows.map((r) =>
      Object.fromEntries(a.tables[k].columns.map((c, i) => [c, r[i]])),
    ),
  checks = [],
  layouts = [],
  errors = [],
  external = [];
const check = (ok, label) => {
  assert(ok, label);
  checks.push(label);
};
const b = await chromium.launch({ channel: "chrome", headless: true });
await mkdir("test-results/commercial", { recursive: true });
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
      if (![base, "blob:", "data:"].some((v) => r.url().startsWith(v)))
        external.push(r.url());
    });
    await p.goto(base + "#commercial");
    await p.locator("#V12 [data-seat-year]").first().waitFor();
    const v10 = p.locator("#V10"),
      v11 = p.locator("#V11"),
      v12 = p.locator("#V12");
    check(
      (await p.locator("#commercial-heading").innerText()) ===
        "Movement and Commercial Context",
      "Chapter title preserved",
    );
    check(
      (
        await p.locator(".commercial-opening .chapter-label").innerText()
      ).includes("DOES A BUSIER STREET MEAN MORE BUSINESS?"),
      "Approved question",
    );
    check(
      (
        await p.locator(".commercial-opening aside strong").innerText()
      ).includes("+2.08%"),
      "Opening numerical finding matches saved capacity stocks",
    );
    async function fit(id, state) {
      const f = p.locator("#" + id);
      await f.evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      await p.waitForTimeout(70);
      const r = await f.evaluate((el) => {
        const b = el.getBoundingClientRect(),
          r = el.querySelector(".figure-rail"),
          v = el.querySelector(".figure-visual");
        return {
          top: b.top,
          bottom: b.bottom,
          rail: [r.clientHeight, r.scrollHeight],
          visual: [v.clientHeight, v.scrollHeight],
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      });
      check(!r.overflow, `${width} ${id} ${state} no page overflow`);
      if (width >= 1024) {
        check(
          r.top >= 67 && r.bottom <= height + 1,
          `${width} ${id} ${state} viewport fit`,
        );
        check(r.rail[1] <= r.rail[0] + 3, `${width} ${id} ${state} rail fit`);
        check(
          r.visual[1] <= r.visual[0] + 3,
          `${width} ${id} ${state} visual fit`,
        );
      }
      layouts.push({ width, height, id, state, ...r });
    }
    async function exactScatter(
      radius = 250,
      variable = "occupied_density",
      block = 500,
    ) {
      const raw = decode(source, "catchments_2025").filter(
          (r) => r.radius_m === radius,
        ),
        valid = raw.filter((r) => r[variable] !== null),
        points = await v10.locator("[data-site]").evaluateAll((es) =>
          es.map((e) => ({
            id: +e.dataset.site,
            x: +e.dataset.xValue,
            y: +e.dataset.yValue,
            seats: +e.dataset.seats,
            r: +e.getAttribute("r"),
          })),
        );
      check(
        points.length === valid.length,
        "Only valid predictor observations plotted",
      );
      for (const r of valid) {
        const point = points.find((p) => p.id === r.sensor_id);
        check(
          point?.x === r[variable] &&
            point?.y ===
              decode(geo, "locations").find((g) => g.sensor_id === r.sensor_id)
                .movements_per_hour,
          "Exact inventory and pedestrian values retained",
        );
        check(
          Math.abs(
            point.r -
              (r.seats === 0
                ? 4
                : 18 *
                  Math.sqrt(r.seats / Math.max(...raw.map((s) => s.seats)))),
          ) < 1e-10,
          "Bubble area and zero ring follow documented size legend",
        );
      }
      const assoc = decode(source, "associations").find(
        (r) =>
          r.radius_m === radius &&
          r.variable === variable &&
          r.spatial_block_m === block,
      );
      check(
        Number(await v10.locator("[data-rho]").getAttribute("data-rho")) ===
          assoc.spearman_rho,
        "Saved correlation unchanged",
      );
      const interpretation = await v10
        .locator("[data-commercial-interpretation]")
        .innerText();
      check(
        interpretation.includes(
          assoc.spearman_rho > 0
            ? "with higher movement"
            : "with lower movement",
        ),
        "Plain-English direction follows saved rank estimate",
      );
      check(
        interpretation.includes(
          assoc.ci_low === null
            ? "interval is withheld"
            : assoc.ci_low <= 0 && assoc.ci_high >= 0
              ? "direction remains uncertain"
              : assoc.ci_low > 0
                ? "interval is above zero"
                : "interval is below zero",
        ),
        "Plain-English uncertainty follows saved interval",
      );
      check(
        interpretation.includes("neither cause nor useful prediction"),
        "No causal or predictive overclaim",
      );
      if (block === 1000)
        check(
          (await v10.locator(".notice").innerText()).includes("withheld"),
          "Insufficient spatial blocks withhold interval",
        );
    }
    const stock = (area) =>
      decode(
        source,
        area === "All CLUE areas" ? "city_stocks" : "area_stocks",
      ).filter((r) => area === "All CLUE areas" || r.clue_small_area === area);
    async function exactMix(
      area = "All CLUE areas",
      year = 2025,
      include = true,
      detail = false,
    ) {
      const rs = stock(area).find((r) => r.census_year === year);
      check(
        Number(
          await v11
            .locator("[data-total-records]")
            .getAttribute("data-total-records"),
        ) ===
          rs.occupied_establishment_records + rs.vacant_records,
        "All source record total independent of display filter",
      );
      check(
        Number(
          await v11
            .locator("[data-occupied-records]")
            .getAttribute("data-occupied-records"),
        ) === rs.occupied_establishment_records,
        "Occupied stock exact",
      );
      check(
        Number(
          await v11
            .locator("[data-vacant-records]")
            .getAttribute("data-vacant-records"),
        ) === rs.vacant_records,
        "Vacant stock explicit and exact",
      );
      check(
        (await v11.locator(".commercial-count-axis").innerText()).includes(
          "largest displayed category",
        ),
        "Common bar scale explained",
      );
      const widths = await v11
        .locator("[data-industry-key]")
        .evaluateAll((es) =>
          es.map((e) => ({
            count: Number(e.dataset.count),
            width: parseFloat(
              e.querySelector(".commercial-mix-track i").style.width,
            ),
          })),
        );
      const largest = Math.max(...widths.map((r) => r.count), 1);
      check(
        widths.every(
          (r) => Math.abs(r.width - (r.count / largest) * 100) < 1e-3,
        ),
        "Relative bar lengths retain common-scale count encoding within browser CSS precision",
      );
      const total =
          rs.occupied_establishment_records + (include ? rs.vacant_records : 0),
        dom = await v11.locator("[data-industry-key]").evaluateAll((es) =>
          es.map((e) => ({
            key: e.dataset.industryKey,
            count: +e.dataset.count,
            percent: +e.dataset.percent,
          })),
        );
      for (const d of dom) {
        const count = detail
          ? decode(industry, "industry").find(
              (r) => r.census_year === year && r.industry_code === d.key,
            ).establishments
          : decode(source, "composition_groups")
              .filter(
                (r) =>
                  r.census_year === year &&
                  r.category === d.key &&
                  (area === "All CLUE areas" || r.clue_small_area === area),
              )
              .reduce((s, r) => s + r.records, 0);
        check(
          d.count === count &&
            Math.abs(d.percent - (count / total) * 100) < 1e-10,
          "Category count and displayed denominator exact",
        );
      }
      const bounds = await v11.evaluate((el) => ({
        strip: el
          .querySelector(".commercial-composition")
          .getBoundingClientRect().bottom,
        legend: el
          .querySelector(".commercial-category-legend")
          .getBoundingClientRect().top,
      }));
      check(
        bounds.strip <= bounds.legend + 1,
        "Composition strip never overlaps its legend",
      );
      check(
        include ||
          !dom.some((r) => r.key === "vacant_space" || r.key === "0000"),
        "Occupied-only display excludes vacant rows",
      );
    }
    async function exactCapacity(area = "All CLUE areas", unit = "count") {
      const rs = stock(area),
        dom = await v12.locator("[data-seat-year]").evaluateAll((es) =>
          es.map((e) => ({
            year: +e.dataset.seatYear,
            indoor: +e.dataset.indoor,
            outdoor: +e.dataset.outdoor,
            total: +e.dataset.total,
            bars: [...e.querySelectorAll("[data-seat-kind]")].map((b) => ({
              kind: b.dataset.seatKind,
              value: +b.dataset.value,
            })),
          })),
        );
      for (const r of rs) {
        const d = dom.find((v) => v.year === r.census_year);
        check(
          d.indoor === r.indoor &&
            d.outdoor === r.outdoor &&
            d.total === r.total_seats,
          "Exact annual seat stocks preserved",
        );
        for (const bar of d.bars)
          check(
            bar.value ===
              (unit === "count"
                ? r[bar.kind]
                : (r[bar.kind] / r.total_seats) * 100),
            "Capacity display unit matches source denominator",
          );
      }
      for (const [key, col] of [
        ["total", "total_seats"],
        ["indoor", "indoor"],
        ["outdoor", "outdoor"],
      ]) {
        const value =
            rs[0][col] > 0 ? (rs[4][col] / rs[0][col] - 1) * 100 : null,
          attr = await v12
            .locator(`[data-capacity-change="${key}"]`)
            .getAttribute("data-change");
        check(
          value === null
            ? attr === null
            : Math.abs(Number(attr) - value) < 1e-10,
          "Endpoint capacity change follows selected area",
        );
      }
    }
    await p
      .locator("#commercial")
      .evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    await p.screenshot({
      path: `test-results/commercial/${width}-opening.png`,
    });
    check(
      (await v11.locator(".commercial-area-link").innerText()).includes(
        "V12",
      ) &&
        (await v12.locator(".commercial-area-link").innerText()).includes(
          "V11",
        ),
      "Both area controls explain their shared selection",
    );
    await exactScatter();
    await exactMix();
    await exactCapacity();
    for (const id of ["V10", "V11", "V12"]) {
      await fit(id, "default");
      await p.screenshot({
        path: `test-results/commercial/${width}-${id}-viewport.png`,
      });
      await p.locator("#" + id).screenshot({
        path: `test-results/commercial/${width}-${id}-figure.png`,
      });
      check(
        (await p.locator("#" + id + " .figure-tools>details").count()) === 2,
        "Exactly two supporting sections",
      );
    }
    const preview = v10.locator('[data-site="3"]');
    await preview.hover();
    check(
      (await v10.getByLabel("Explore a commercial location").inputValue()) ===
        "2",
      "Hover keeps persistent location",
    );
    await preview.click();
    await p.mouse.move(0, 0);
    check(
      (await v10.getByLabel("Explore a commercial location").inputValue()) ===
        "3",
      "Bubble click synchronizes location control",
    );
    await preview.focus();
    await p.keyboard.press("Home");
    const first = await v10
      .getByLabel("Explore a commercial location")
      .locator("option")
      .first()
      .getAttribute("value");
    check(
      (await v10.getByLabel("Explore a commercial location").inputValue()) ===
        first,
      "Keyboard explores locations",
    );
    for (const variable of ["retail_share", "seats_density", "vacancy_share"]) {
      await v10
        .getByLabel("Inventory measure", { exact: true })
        .selectOption(variable);
      await exactScatter(250, variable);
      check(
        (await v10.locator(".commercial-scatter svg").textContent()).includes(
          variable === "seats_density" ? "seats / km²" : "% of",
        ),
        "Axes use readable predictor-specific units",
      );
    }
    await v10.locator(".commercial-advanced>summary").click();
    await v10
      .getByLabel("Spatial block size", { exact: true })
      .selectOption("1000");
    await exactScatter(250, "vacancy_share", 1000);
    await v10
      .getByLabel("Axis transformation", { exact: true })
      .selectOption("log1p");
    check(
      (await v10.locator(".commercial-scatter svg").textContent()).includes(
        "ln(1 + proportion)",
      ),
      "Log shares transform original proportions",
    );
    await v10.locator(".commercial-advanced>summary").click();
    await fit("V10", "transformed axes with withheld interval");
    if (width === 1280)
      for (const radius of [150, 250, 400])
        for (const variable of [
          "occupied_density",
          "seats_density",
          "retail_share",
          "food_share",
          "vacancy_share",
        ]) {
          await v10
            .getByLabel("Catchment radius", { exact: true })
            .selectOption(String(radius));
          await v10
            .getByLabel("Inventory measure", { exact: true })
            .selectOption(variable);
          await exactScatter(radius, variable, 1000);
        }
    await v10
      .getByRole("button", { name: "Reset relationships", exact: true })
      .click();
    await exactScatter();
    await v11.locator('[data-composition-category="vacant_space"]').click();
    check(
      (await v11
        .locator('[data-industry-key="vacant_space"]')
        .getAttribute("aria-pressed")) === "true",
      "Strip selects corresponding bar",
    );
    await v11.locator('[data-industry-key="retail"]').focus();
    await p.keyboard.press("Enter");
    check(
      (await v11
        .locator('[data-industry-key="retail"]')
        .getAttribute("aria-pressed")) === "true",
      "Keyboard selects category",
    );
    await v11
      .getByRole("button", { name: "Occupied only", exact: true })
      .click();
    await exactMix("All CLUE areas", 2025, false);
    await v11
      .getByLabel("V11 CLUE area", { exact: true })
      .selectOption("Carlton");
    await exactMix("Carlton", 2025, false);
    await exactCapacity("Carlton");
    check(
      (await v12.getByLabel("V12 CLUE area", { exact: true }).inputValue()) ===
        "Carlton",
      "Area flows from mix to capacity",
    );
    await v12
      .getByLabel("V12 CLUE area", { exact: true })
      .selectOption("Docklands");
    await exactMix("Docklands", 2025, false);
    await exactCapacity("Docklands");
    check(
      (await v11.getByLabel("V11 CLUE area", { exact: true }).inputValue()) ===
        "Docklands",
      "Area flows from capacity to mix",
    );
    if (width === 1280)
      for (const area of [
        ...new Set(decode(source, "area_stocks").map((r) => r.clue_small_area)),
      ]) {
        await v12
          .getByLabel("V12 CLUE area", { exact: true })
          .selectOption(area);
        await exactCapacity(area);
        await exactMix(area, 2025, false);
      }
    await v11
      .getByRole("button", { name: "Detailed industries", exact: true })
      .click();
    await v11
      .locator(".commercial-mix-bars.detail [data-industry-key]")
      .first()
      .waitFor();
    check(
      await v11.getByLabel("V11 CLUE area", { exact: true }).isDisabled(),
      "Detailed industry scope is explicitly citywide only",
    );
    await exactMix("All CLUE areas", 2025, false, true);
    await fit("V11", "detailed industries");
    await v11.screenshot({
      path: `test-results/commercial/${width}-V11-detail.png`,
    });
    const outside = decode(industry, "industry").find(
      (r) =>
        r.census_year === 2025 &&
        r.industry_code !== "0000" &&
        !decode(industry, "industry")
          .filter((r) => r.census_year === 2025 && r.industry_code !== "0000")
          .sort((a, b) => b.establishments - a.establishments)
          .slice(0, 12)
          .some((s) => s.industry_code === r.industry_code),
    ).industry_code;
    await v11
      .getByLabel("Explore an industry", { exact: true })
      .selectOption(outside);
    check(
      (await v11.locator(`[data-industry-key="${outside}"]`).count()) === 1,
      "Industry outside fixed twelve becomes visible when selected",
    );
    await exactMix("All CLUE areas", 2025, false, true);
    const missingCode = decode(industry, "industry").find(
      (r) =>
        r.census_year === 2025 &&
        r.industry_code !== "0000" &&
        !decode(industry, "industry").some(
          (t) => t.census_year === 2021 && t.industry_code === r.industry_code,
        ),
    ).industry_code;
    await v11
      .getByLabel("Explore an industry", { exact: true })
      .selectOption(missingCode);
    await v11
      .getByLabel("Composition year", { exact: true })
      .selectOption("2021");
    check(
      (await v11
        .getByLabel("Explore an industry", { exact: true })
        .inputValue()) === missingCode,
      "Missing code selection remains held across years",
    );
    check(
      (await v11.locator(".commercial-insight").innerText()).includes(
        "missing is not treated as zero",
      ),
      "Missing source category is disclosed, never invented as zero",
    );
    check(
      (await v11.locator(`[data-industry-key="${missingCode}"]`).count()) === 0,
      "Unavailable selected industry is not fabricated as a bar",
    );
    await v11
      .getByLabel("Composition year", { exact: true })
      .selectOption("2025");
    await exactMix("All CLUE areas", 2025, false, true);
    await fit("V11", "selected industry outside fixed set");
    await v11
      .locator(".figure-tools>details")
      .first()
      .locator("summary")
      .click();
    const codeDownload = p.waitForEvent("download");
    await v11
      .getByRole("button", { name: "Download complete evidence", exact: true })
      .click();
    const codeFile = await codeDownload,
      codeEvidence = JSON.parse(await readFile(await codeFile.path(), "utf8"));
    assert.deepEqual(codeEvidence.additional_evidence, industry);
    checks.push("All detailed industry codes preserved in complete download");
    await v11
      .locator(".figure-tools>details")
      .first()
      .locator("summary")
      .click();
    await v12
      .getByLabel("V12 CLUE area", { exact: true })
      .selectOption("Parkville");
    check(
      (await v11.getByLabel("V11 CLUE area", { exact: true }).inputValue()) ===
        "All CLUE areas",
      "Citywide code scope survives capacity-area change",
    );
    await v11
      .getByRole("button", { name: "Broad groups", exact: true })
      .click();
    check(
      (await v11.getByLabel("V11 CLUE area", { exact: true }).inputValue()) ===
        "Parkville",
      "Returning to broad restores shared area",
    );
    await exactMix("Parkville", 2025, false);
    await v11
      .getByLabel("Composition year", { exact: true })
      .selectOption("2021");
    await exactMix("Parkville", 2021, false);
    await exactCapacity("Parkville");
    await v12
      .getByRole("button", { name: "Share of annual total", exact: true })
      .click();
    await exactCapacity("Parkville", "share");
    await fit("V12", "area and share units");
    const seat = v12.locator('[data-seat-year="2021"]');
    await seat.hover();
    check(
      (await v12
        .getByLabel("Explore seating year", { exact: true })
        .inputValue()) === "2025",
      "Capacity hover preserves held year",
    );
    await seat.click();
    await p.mouse.move(0, 0);
    check(
      (await v12
        .getByLabel("Explore seating year", { exact: true })
        .inputValue()) === "2021",
      "Capacity click holds year",
    );
    await seat.focus();
    await p.keyboard.press("End");
    check(
      (await v12
        .getByLabel("Explore seating year", { exact: true })
        .inputValue()) === "2025",
      "Capacity keyboard End",
    );
    await p.keyboard.press("ArrowLeft");
    check(
      (await v12
        .getByLabel("Explore seating year", { exact: true })
        .inputValue()) === "2024",
      "Capacity arrow-key selection",
    );
    check(
      Number(
        await v12
          .locator("[data-selected-seats]")
          .getAttribute("data-selected-seats"),
      ) === stock("Parkville").find((r) => r.census_year === 2024).total_seats,
      "Exact selected-year capacity insight",
    );
    await v12
      .getByRole("button", { name: "Reset capacity", exact: true })
      .click();
    await exactCapacity();
    await v11
      .getByRole("button", { name: "Reset commercial mix", exact: true })
      .click();
    await exactMix();
    for (const f of [v10, v11, v12]) {
      await f
        .locator(".figure-tools>details")
        .nth(1)
        .locator("summary")
        .click();
      check(
        (await f.locator(".commercial-guide>section").count()) === 3,
        "Three-column reading guide",
      );
      const axe = await new AxeBuilder({ page: p })
        .include("#" + (await f.getAttribute("id")))
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      check(
        axe.violations.length === 0,
        "No WCAG axe violations: " + axe.violations.map((v) => v.id).join(","),
      );
      check(
        !(await f.locator(".commercial-guide").innerText()).includes(
          "[object Object]",
        ),
        "Metadata is readable language",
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
      const d = await event,
        json = JSON.parse(await readFile(await d.path(), "utf8"));
      assert.deepEqual(json.evidence, source);
      checks.push("Complete source evidence download preserves exact values");
      const part = p.waitForEvent("download");
      await f
        .getByRole("button", { name: "Download this selection", exact: true })
        .click();
      const selected = await part,
        j = JSON.parse(await readFile(await selected.path(), "utf8"));
      check(
        j.rows.length ===
          ((await f.getAttribute("id")) === "V10"
            ? 26
            : (await f.getAttribute("id")) === "V11"
              ? 4
              : 5),
        "Selection download keeps full selected evidence",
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
    "test-results/commercial/report.json",
    JSON.stringify(
      { checks: checks.length, layouts, errors, external },
      null,
      2,
    ) + "\n",
  );
} finally {
  await b.close();
}
