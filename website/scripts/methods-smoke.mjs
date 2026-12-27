import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:4173/melbourne-in-motion/",
  out = "test-results/methods";
await mkdir(out, { recursive: true });
const manifest = JSON.parse(
  await readFile("public/data/v1/manifest.json", "utf8"),
);
const load = async (id) =>
  JSON.parse(
    await readFile(
      "public/data/v1/" + manifest.assets.find((a) => a.id === id).path,
      "utf8",
    ),
  );
const assets = Object.fromEntries(
  await Promise.all(
    [2021, 2022, 2023, 2024, 2025, 2026].map(async (y) => [
      y,
      await load(`coverage-${y}`),
    ]),
  ),
);
const decode = (a, id) =>
  a.tables[id].rows.map((r) =>
    Object.fromEntries(a.tables[id].columns.map((c, i) => [c, r[i]])),
  );
const source = (y, id) =>
  decode(assets[y], "coverage")
    .filter((r) => r.sensor_id === id)
    .map((r) => ({ ...r, date: assets[y].parameters.dates[r.date_index] }));
let checks = 0;
const layouts = [],
  errors = [],
  external = [];
const check = (v, msg) => {
  assert(v, msg);
  checks++;
};
const b = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [820, 1180],
    [390, 844],
    [320, 740],
  ]) {
    const context = await b.newContext({
      viewport: { width, height },
      reducedMotion: "reduce",
      hasTouch: width < 1024,
      acceptDownloads: true,
    });
    const p = await context.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    p.on("request", (r) => {
      if (![base, "blob:", "data:"].some((v) => r.url().startsWith(v)))
        external.push(r.url());
    });
    await p.goto(base + "#conclusion");
    await p.locator('[data-finding="unusual"]').waitFor();
    const f = p.locator("#V14");
    await f.locator(".coverage-annual").waitFor();
    check(
      (await p.locator(".conclusion-findings>li").count()) === 6,
      "Six editorial findings",
    );
    check(
      (await p.locator('[data-finding="change"]').innerText()).includes(
        "-0.66%",
      ),
      "Matched estimate verified",
    );
    check(
      (await p.locator('[data-finding="night"]').innerText()).includes("1.83×"),
      "Median-location night ratio",
    );
    check(
      (await p.locator("#methodology").innerText()).includes("4,196,823"),
      "Audited integrated count",
    );
    check(
      !(await p.locator("#closing").innerText()).includes(
        "Designed and developed",
      ) &&
        !(await p.locator("#closing").innerText()).includes(
          "Independent data science portfolio publication",
        ),
      "Removed footer credit lines",
    );
    check(
      (await p.locator('#closing a[href="#intro"]').count()) === 1,
      "Only the title/arrow back-to-top link remains",
    );
    check(
      (await p
        .getByRole("navigation", { name: "Chapters", exact: true })
        .getByRole("link", { name: "08 Conclusion", exact: true })
        .count()) === 1,
      "Renamed Conclusion navigation preserves anchor",
    );
    check(
      (await p.locator('[data-finding="places"]>strong').innerText()).includes(
        "5 hourly leaders",
      ),
      "Hourly leaders label",
    );
    check(
      (await f
        .locator('.coverage-eligibility-flag [data-coverage-count="excluded"]')
        .count()) === 1 &&
        (await f
          .locator('.coverage-status-counts [data-coverage-count="excluded"]')
          .count()) === 0,
      "Eligibility flag visually separate from status counts",
    );
    check(
      (await p
        .locator(
          '#closing a[href="https://miladnooraei.github.io/milad-portfolio/"]',
        )
        .count()) === 1,
      "Portfolio link",
    );
    async function fit(state) {
      await f.evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      await p.waitForTimeout(60);
      const r = await f.evaluate((el) => {
        const r = el.getBoundingClientRect(),
          v = el.querySelector(".figure-visual"),
          rail = el.querySelector(".figure-rail");
        return {
          top: r.top,
          bottom: r.bottom,
          h: r.height,
          visual: [v.clientHeight, v.scrollHeight],
          rail: [rail.clientHeight, rail.scrollHeight],
          chapterOverflow: [...el.querySelectorAll("*")]
            .filter(
              (e) => e.checkVisibility() && !e.closest("details:not([open])"),
            )
            .some((e) => e.getBoundingClientRect().right > innerWidth + 1),
          pageOverflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      });
      check(
        !r.chapterOverflow,
        `${width}: Chapter 08 no visible overflow, ${state}`,
      );
      if (width >= 1024) {
        check(
          r.top >= 68 && r.bottom <= height + 1,
          `${width}: V14 complete viewport fit ${state}`,
        );
        check(r.visual[1] <= r.visual[0] + 2, "Visual fits available space");
        check(r.rail[1] <= r.rail[0] + 2, "Controls fit available space");
      }
      layouts.push({ width, height, state, ...r });
    }
    async function validate(y, id) {
      const rs = source(y, id),
        nodes = await f.locator("[data-coverage-date]").evaluateAll((es) =>
          es.map((e) => ({
            date: e.dataset.coverageDate,
            status: e.dataset.status,
            ratio: e.getAttribute("data-completeness"),
            hours: e.getAttribute("data-hours"),
          })),
        );
      check(nodes.length === rs.length, "Full matched date count");
      for (const [i, n] of nodes.entries()) {
        const r = rs[i];
        check(
          n.date === r.date &&
            n.status === r.status &&
            n.ratio ===
              (r.completeness_ratio === null
                ? null
                : String(r.completeness_ratio)) &&
            n.hours ===
              (r.observed_hour_labels === null
                ? null
                : String(r.observed_hour_labels)),
          "Calendar preserves exact source fields",
        );
      }
      for (const [key, predicate] of [
        ["complete", (r) => r.status === "complete"],
        ["incomplete", (r) => r.status === "incomplete"],
        ["excluded", (r) => r.eligible_primary === false],
      ])
        check(
          Number(
            await f.locator(`[data-coverage-count="${key}"]`).innerText(),
          ) === rs.filter(predicate).length,
          "Status/eligibility counts match source",
        );
    }
    async function year(y) {
      await f
        .getByLabel("Coverage year", { exact: true })
        .selectOption(String(y));
      await f.locator(`[data-coverage-date="${y}-01-01"]`).waitFor();
    }
    await validate(2025, 2);
    await fit("default");
    // Exhaustively validate all 21,420 exported sensor-day rows once.
    if (width === 1280) {
      for (const y of [2021, 2022, 2023, 2024, 2025, 2026]) {
        await year(y);
        for (const id of [2, 3, 9, 24, 41, 54, 58, 62, 67, 72]) {
          await f
            .getByLabel("Coverage location", { exact: true })
            .selectOption(String(id));
          await validate(y, id);
        }
      }
      await f
        .getByRole("button", { name: "Reset coverage view", exact: true })
        .click();
      await f.locator('[data-coverage-date="2025-01-01"]').waitFor();
    }
    const heldDate = await f
      .getByLabel("Inspect coverage date", { exact: true })
      .inputValue();
    await f.locator('[data-coverage-month-date="2025-01-02"]').hover();
    check(
      (await f.locator(".coverage-date").innerText()).includes("PREVIEW"),
      "Hover clearly labeled preview",
    );
    check(
      (await f
        .getByLabel("Inspect coverage date", { exact: true })
        .inputValue()) === heldDate,
      "Hover does not change held date",
    );
    await p.mouse.move(0, 0);
    await f.locator('[data-coverage-month-date="2025-01-02"]').click();
    check(
      (await f
        .getByLabel("Inspect coverage date", { exact: true })
        .inputValue()) === "2025-01-02",
      "Month click holds date",
    );
    await f.locator('[data-coverage-date="2025-01-02"]').focus();
    await p.keyboard.press("ArrowRight");
    check(
      (await f
        .getByLabel("Inspect coverage date", { exact: true })
        .inputValue()) === "2025-01-03",
      "Annual keyboard advances date",
    );
    await f
      .getByLabel("Inspect calendar month", { exact: true })
      .selectOption("3");
    await fit("six-week month");
    check(
      (await f
        .locator('[data-coverage-month-date="2025-03-31"]')
        .evaluate((e) => e.style.gridRow)) === "6",
      "Six-week month not clipped",
    );
    const incomplete = source(2025, 2).find(
      (r) => r.status === "incomplete" && r.eligible_primary,
    );
    await f
      .getByLabel("Inspect coverage date", { exact: true })
      .fill(incomplete.date);
    check(
      (await f.locator(".coverage-date").innerText()).includes("95.83%"),
      "Incomplete percentage readable",
    );
    check(
      (await f.locator(".coverage-date").innerText()).includes(
        "23 observed hour labels",
      ),
      "Observed labels retained",
    );
    await f
      .getByLabel("Coverage rows", { exact: true })
      .selectOption("eligible only");
    check(
      (await f.locator("[data-coverage-date]").count()) ===
        source(2025, 2).filter((r) => r.eligible_primary).length,
      "Eligibility-only mode preserved",
    );
    await f
      .getByLabel("Coverage rows", { exact: true })
      .selectOption("all statuses");
    await year(2024);
    await f
      .getByLabel("Inspect coverage date", { exact: true })
      .fill("2024-02-28");
    await f.locator('[data-coverage-month-date="2024-02-28"]').focus();
    await p.keyboard.press("ArrowRight");
    check(
      (await f
        .getByLabel("Inspect coverage date", { exact: true })
        .inputValue()) === "2024-03-01",
      "Keyboard skips omitted leap day",
    );
    await year(2026);
    await f.getByLabel("Coverage location", { exact: true }).selectOption("54");
    await f
      .getByLabel("Inspect coverage date", { exact: true })
      .fill("2026-12-22");
    await p.mouse.move(0, 0); // Clear legitimate transient hover after input auto-scroll.
    await p
      .waitForFunction(() =>
        document
          .querySelector("#V14 .coverage-date")
          ?.textContent?.includes("Unavailable"),
      )
      .catch(async (error) => {
        console.error({
          width,
          date: await f
            .getByLabel("Inspect coverage date", { exact: true })
            .inputValue(),
          location: await f
            .getByLabel("Coverage location", { exact: true })
            .inputValue(),
          summary: await f.locator(".coverage-date").innerText(),
        });
        throw error;
      });
    check(
      (await f.locator(".coverage-date").innerText()).includes("Unavailable"),
      "Null coverage remains unavailable",
    );
    check(
      (await f.locator(".coverage-date").innerText()).includes(
        "Outside observed span",
      ),
      "Outside span distinguished from zero",
    );
    const yearFits = await f
      .getByLabel("Coverage year", { exact: true })
      .evaluate((el) => {
        const s = getComputedStyle(el),
          c = document.createElement("canvas").getContext("2d");
        c.font = s.font;
        return (
          el.clientWidth -
            parseFloat(s.paddingLeft) -
            parseFloat(s.paddingRight) -
            24 >=
          c.measureText(el.selectedOptions[0].textContent).width
        );
      });
    check(yearFits, "Full 2026 (partial) label fits");
    await fit("partial year / unsupported");
    await f
      .getByRole("button", { name: "Reset coverage view", exact: true })
      .click();
    await f.locator('[data-coverage-date="2025-01-01"]').waitFor();
    check(
      (await f
        .getByLabel("Coverage location", { exact: true })
        .inputValue()) === "2" &&
        (await f.getByLabel("Coverage rows", { exact: true }).inputValue()) ===
          "all statuses",
      "Reset restores all defaults",
    );
    await f.locator(".figure-tools>details").first().locator("summary").click();
    for (const [name, full] of [
      ["Download coverage selection", false],
      ["Download complete year evidence", true],
    ]) {
      const dl = p.waitForEvent("download");
      await f.getByRole("button", { name, exact: true }).click();
      const d = await dl,
        data = JSON.parse(await readFile(await d.path(), "utf8"));
      assert.deepEqual(
        data,
        full
          ? assets[2025]
          : {
              year: assets[2025].meta.period,
              location: "Bourke Street Mall (South)",
              held_date: "2025-01-01",
              display_filter: "all statuses",
              rows: source(2025, 2),
            },
      );
      checks++;
    }
    check(
      (await f.locator("table tbody tr").count()) === 357,
      "Accessible evidence table complete",
    );
    await f.locator(".figure-tools>details").last().locator("summary").click();
    const axe = await new AxeBuilder({ page: p })
      .include("#methods")
      .include("#closing")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    check(axe.violations.length === 0, JSON.stringify(axe.violations));
    await f.locator(".figure-tools>details").first().locator("summary").click();
    await f.locator(".figure-tools>details").last().locator("summary").click();
    for (const id of [
      "conclusion",
      "methodology",
      "V14",
      "sources",
      "closing",
    ]) {
      await p
        .locator("#" + id)
        .evaluate((e) =>
          e.scrollIntoView({ block: "start", behavior: "instant" }),
        );
      await p.waitForTimeout(80);
      await p.screenshot({ path: `${out}/${width}-${id}.png` });
      if (width === 1440 || width === 390)
        await p
          .locator("#" + id)
          .screenshot({ path: `${out}/${width}-${id}-full.png` });
    }
    // No hidden or invalid in-page links in the new content.
    const invalid = await p
      .locator('#methods a[href^="#"],#closing a[href^="#"]')
      .evaluateAll((es) =>
        es
          .filter((e) => !document.getElementById(e.hash.slice(1)))
          .map((e) => e.hash),
      );
    check(!invalid.length, "All in-page links resolve");
    if (width === 1440) {
      for (const id of [
        "conclusion",
        "methodology",
        "V14",
        "sources",
        "closing",
      ]) {
        await p.goto(base + "?anchor-check=" + id + "#" + id);
        await p.locator(".conclusion-findings>li").last().waitFor();
        await p.locator("#V14 .coverage-annual").waitFor();
        await p.waitForFunction((id) => {
          const el = document.getElementById(id);
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return r.top < innerHeight && r.bottom > 68;
        }, id);
        check(true, "Fresh-load direct anchor resolves: " + id);
      }
      for (const summary of await p
        .locator("#methodology details>summary")
        .all())
        await summary.click();
      const expanded = await new AxeBuilder({ page: p })
        .include("#methodology")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      check(
        expanded.violations.length === 0,
        "Expanded technical methodology accessible",
      );
      await p.locator("#closing .footer-title").focus();
      check(
        await p
          .locator("#closing .footer-title")
          .evaluate(
            (e) =>
              document.activeElement === e && !!e.getAttribute("aria-label"),
          ),
        "Large arrow link has keyboard focus and accessible name",
      );
      await p.keyboard.press("Enter");
      check(
        p.url().endsWith("#intro"),
        "Large arrow/title link returns to top with keyboard",
      );
      await p
        .getByRole("navigation", { name: "Chapters", exact: true })
        .getByRole("link", { name: "08 Conclusion", exact: true })
        .click();
      await p.waitForFunction(
        () =>
          document
            .querySelector('.nav nav a[href="#methods"]')
            ?.getAttribute("aria-current") === "location",
      );
      check(
        p.url().endsWith("#methods"),
        "Conclusion anchor, active highlight and scroll tracking preserved",
      );
    }
    await context.close();
  }
  check(!errors.length, "No browser errors");
  check(!external.length, "No external runtime requests");
  await writeFile(
    `${out}/report.json`,
    JSON.stringify({ checks, layouts, errors, external }, null, 2),
  );
  console.log(
    JSON.stringify(
      { checks, layouts: layouts.length, errors, external },
      null,
      2,
    ),
  );
} finally {
  await b.close();
}
