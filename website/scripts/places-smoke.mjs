import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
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
  layouts = [],
  errors = [],
  external = [];
const check = (ok, label) => {
  assert(ok, label);
  checks.push(label);
};
const m = JSON.parse(await readFile("public/data/v1/manifest.json", "utf8"));
const load = async (id) =>
  JSON.parse(
    await readFile(
      "public/data/v1/" + m.assets.find((a) => a.id === id).path,
      "utf8",
    ),
  );
const profiles = await load("rhythm-locations"),
  geo = await load("locations"),
  ctx = JSON.parse(
    await readFile("public/geography/melbourne-context.json", "utf8"),
  );
const decode = (t) =>
  t.rows.map((r) => Object.fromEntries(t.columns.map((c, i) => [c, r[i]])));
const source = decode(profiles.tables.hourly),
  locations = decode(geo.tables.locations),
  byId = new Map(locations.map((p) => [p.sensor_id, p]));
const hourly = (h, w) =>
  source
    .filter((r) => r.hour === h && r.is_weekend === w)
    .sort(
      (a, b) =>
        b.movements_per_hour - a.movements_per_hour ||
        a.sensor_id - b.sensor_id,
    );
await mkdir("test-results/places", { recursive: true });
try {
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [390, 844],
    [820, 1180],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: "reduce",
      acceptDownloads: true,
    });
    const p = await context.newPage();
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
    await p.goto(base + "#city");
    await p.locator("#V03 [data-place]").first().waitFor();
    await p.waitForTimeout(120);
    check(
      (await p.locator(".city-opening-finding").innerText()).includes(
        "Five locations. One changing leader.",
      ),
      "Fixed five-leader chapter finding comes from the validated weekday profiles",
    );
    const figure = p.locator("#V03");
    async function fit(state) {
      await p
        .locator(height >= 800 && width >= 1024 ? "#city" : "#V03")
        .evaluate((el) =>
          el.scrollIntoView({ block: "start", behavior: "instant" }),
        );
      await p.waitForTimeout(160);
      const r = await figure.evaluate((el) => {
        const f = el.getBoundingClientRect(),
          rail = el.querySelector(".figure-rail"),
          visual = el.querySelector(".figure-visual"),
          opening = document
            .querySelector("#city > .chapter-lead")
            .getBoundingClientRect();
        return {
          top: f.top,
          bottom: f.bottom,
          openingTop: opening.top,
          rail: [rail.clientHeight, rail.scrollHeight],
          visual: [visual.clientHeight, visual.scrollHeight],
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      });
      check(!r.overflow, `${width}: no horizontal page overflow (${state})`);
      if (width >= 1024) {
        check(
          r.bottom <= height - 4,
          `${width}×${height}: complete V03 fits (${state})`,
        );
        check(
          r.rail[1] <= r.rail[0] + 3,
          `${width}: readable controls and insight fit (${state})`,
        );
        check(
          r.visual[1] <= r.visual[0] + 4,
          `${width}: primary view has no vertical clipping (${state})`,
        );
        if (height >= 800)
          check(
            r.openingTop >= 68,
            `${width}: compact chapter opening and complete chart fit together`,
          );
        else check(r.top >= 68, `${width}: chart clears sticky navigation`);
      }
      layouts.push({ width, height, state, ...r });
    }
    const expected = (h, w, id) => hourly(h, w).find((r) => r.sensor_id === id);
    async function insight(h, w, id) {
      const r = expected(h, w, id),
        rank = hourly(h, w).findIndex((r) => r.sensor_id === id) + 1;
      check(
        (await p.locator(".places-insight").innerText()).includes(
          Math.round(r.movements_per_hour).toLocaleString("en-AU"),
        ),
        `Saved mean rate agrees for ${id}, hour ${h}, weekend ${w}`,
      );
      check(
        (await p.locator(".places-insight").innerText()).includes("#" + rank),
        `Saved ranking agrees for ${id}`,
      );
      check(
        (await p.locator(".places-insight h4").innerText()) ===
          byId.get(id).sensor_description,
        "Meaningful full location name is visible",
      );
    }
    await fit("2D default");
    await insight(17, false, 41);
    check(
      (await figure.locator("[data-place]").count()) === 26,
      "All 26 exact reference markers exist",
    );
    const stationNames = ctx.labels
      .filter((l) => l.kind === "station")
      .map((l) => l.name);
    check(
      stationNames.includes("Flinders Street Station") &&
        ctx.labels.some((l) => l.name === "Yarra River"),
      "Actual official station and Yarra references are available",
    );
    const radii = await figure
      .locator("[data-place]")
      .evaluateAll((es) =>
        Object.fromEntries(
          es.map((e) => [e.dataset.place, +e.getAttribute("r")]),
        ),
      );
    for (const place of locations) {
      const v = expected(17, false, place.sensor_id).movements_per_hour;
      check(
        Math.abs(
          radii[place.sensor_id] - Math.max(3.5, 23 * Math.sqrt(v / 4000)),
        ) < 1e-8,
        "Circle area uses the fixed documented scale",
      );
    }
    await figure
      .getByRole("button", { name: "Zoom map in", exact: true })
      .click();
    const afterZoom = await figure
      .locator('[data-place="41"]')
      .getAttribute("r");
    check(
      +afterZoom === radii[41],
      "Map zoom preserves quantitative marker size",
    );
    const map = figure.locator(".places-map > svg");
    await map.focus();
    const oldX = await figure.locator('[data-place="41"]').getAttribute("cx");
    await p.keyboard.press("ArrowRight");
    check(
      (await figure.locator('[data-place="41"]').getAttribute("cx")) !== oldX,
      "Keyboard map pan changes the view",
    );
    await figure
      .getByRole("button", { name: "Reset map", exact: true })
      .click();
    await figure.locator('[data-place="41"]').click();
    await figure
      .getByRole("group", { name: "Overlapping monitored locations" })
      .waitFor();
    check(
      (await figure.locator(".places-nearby > button").count()) > 1,
      "Overlapping exact coordinates remain individually discoverable",
    );
    await figure
      .getByRole("button", { name: "Close nearby locations" })
      .click();
    await figure.locator('[data-place="9"]').focus();
    await p.keyboard.press("Enter");
    check(
      (await figure.locator("select").inputValue()) === "9",
      "Keyboard map selection updates the shared location",
    );
    await insight(17, false, 9);
    await figure
      .getByRole("button", { name: "Close nearby locations" })
      .click()
      .catch(() => {});
    for (const [label, h] of [
      ["Morning commute", 8],
      ["Midday", 12],
      ["Evening rush", 17],
      ["Late night", 23],
    ]) {
      await figure.getByRole("button", { name: label, exact: true }).click();
      check(
        (await figure.locator("input[type=range]").inputValue()) === String(h),
        "Time shortcut selects its documented hour",
      );
      await insight(h, false, 9);
    }
    await figure.getByRole("button", { name: "Weekends", exact: true }).click();
    await insight(23, true, 9);
    await figure
      .getByRole("button", { name: "Animated rankings", exact: true })
      .click();
    check(
      (await figure.locator("input[type=range]").inputValue()) === "23" &&
        (await figure.locator("select").inputValue()) === "9",
      "Rank view preserves shared hour and location",
    );
    await figure.locator("select").selectOption("27");
    await insight(23, true, 27);
    check(
      await figure.locator('[data-rank-place="27"]').isVisible(),
      "Selected outside-top-10 location stays discoverable",
    );
    check(
      (await figure
        .locator('.places-race-row[aria-hidden="false"]')
        .count()) === 11,
      "Top 10 includes one extra selected location when needed",
    );
    await fit("rankings top 10 + selected");
    await figure.getByLabel("Show all 26 locations").check();
    check(
      (await figure
        .locator('.places-race-row[aria-hidden="false"]')
        .count()) === 26,
      "All 26 rankings are available",
    );
    await fit("rankings all 26");
    const rowRects = await figure
      .locator('.places-race-row[aria-hidden="false"]')
      .evaluateAll((es) =>
        es.map((e) => {
          const r = e.getBoundingClientRect();
          return { x: r.x, y: r.y, h: r.height };
        }),
      );
    check(
      new Set(rowRects.map((r) => `${Math.round(r.x)}-${Math.round(r.y)}`))
        .size === 26,
      "Ranking rows do not overlap",
    );
    check(
      await figure
        .locator(".places-race-row")
        .first()
        .evaluate((el) =>
          getComputedStyle(el)
            .transitionDuration.split(",")
            .every((v) => parseFloat(v) === 0),
        ),
      "Reduced motion disables rank interpolation",
    );
    await figure
      .getByRole("button", { name: "Morning commute", exact: true })
      .click();
    await figure.getByRole("button", { name: "Weekdays", exact: true }).click();
    await figure.locator("select").selectOption("9");
    await figure
      .getByRole("button", { name: "3D activity map", exact: true })
      .click();
    await figure.locator("canvas").first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(450);
    await insight(8, false, 9);
    await fit("3D geography");
    const heightKey = await figure
      .locator(".places-height-key")
      .evaluate((el) => {
        const key = el.getBoundingClientRect(),
          plot = el.closest(".places-3d").getBoundingClientRect();
        return {
          text: el.textContent,
          fits:
            key.left >= plot.left &&
            key.right <= plot.right &&
            key.top >= plot.top &&
            key.bottom <= plot.bottom,
        };
      });
    check(
      heightKey.fits &&
        heightKey.text.includes("4,000") &&
        heightKey.text.includes("0"),
      "Fixed numerical height legend remains fully readable at every viewport",
    );
    const chart = figure.locator(".js-plotly-plot");
    const geometry = await chart.evaluate((el) => ({
      ids: el.data[0].customdata,
      x: el.data[0].x,
      y: el.data[0].y,
      z: el.data[0].z,
      colors: el._fullData[0].facecolor,
      zrange: el.layout.scene.zaxis.range,
      contextMeshes: el.data.slice(2, 4).map((t) => t.i.length),
    }));
    check(
      geometry.colors.filter((c) => c === "#F5B85A").length === 12 &&
        geometry.colors.filter((c) => c === "#6EAAFF").length === 300,
      "Actual rendered columns use gold selection and blue ordinary locations",
    );
    check(
      geometry.zrange[1] === 4200,
      "3D height domain stays fixed at the same global scale",
    );
    check(
      geometry.contextMeshes.every((n) => n > 0),
      "3D renders real water and park surfaces",
    );
    for (let i = 0; i < geometry.ids.length; i += 8) {
      const id = geometry.ids[i],
        s = byId.get(id);
      check(
        Math.abs(
          (geometry.x[i] + geometry.x[i + 1]) / 2 -
            (s.longitude - 144.96) *
              111195 *
              Math.cos((-37.81 * Math.PI) / 180),
        ) < 1e-7,
        "3D column remains on the exact sensor reference longitude",
      );
      check(
        Math.abs(
          (geometry.y[i] + geometry.y[i + 2]) / 2 -
            (s.latitude + 37.81) * 111195,
        ) < 1e-7,
        "3D column remains on the exact sensor reference latitude",
      );
      check(
        geometry.z[i + 4] === expected(8, false, id).movements_per_hour,
        "3D height equals the saved mean rate",
      );
    }
    await chart.evaluate((el) =>
      el.emit("plotly_click", { points: [{ customdata: 4 }] }),
    );
    check(
      (await figure.locator("select").inputValue()) === "4",
      "3D selection synchronizes the shared location",
    );
    const cameraBefore = await chart.evaluate((el) =>
      JSON.stringify(el._fullLayout.scene._scene.getCamera()),
    );
    await figure
      .getByRole("button", { name: "Zoom 3D map in", exact: true })
      .click();
    await p.waitForTimeout(120);
    check(
      (await chart.evaluate((el) =>
        JSON.stringify(el._fullLayout.scene._scene.getCamera()),
      )) !== cameraBefore,
      "3D zoom works",
    );
    for (const name of ["Reverse angle", "Top view", "Reset camera"]) {
      await figure.getByRole("button", { name, exact: true }).click();
      await p.waitForTimeout(100);
    }
    await p.screenshot({ path: `test-results/places/${width}-3d.png` });
    await figure.getByRole("button", { name: "2D map", exact: true }).click();
    check(
      (await figure.locator("select").inputValue()) === "4" &&
        (await figure.locator("input[type=range]").inputValue()) === "8",
      "Returning to 2D preserves shared selection and hour",
    );
    await insight(8, false, 4);
    await fit("2D returned");
    await figure.getByText("View data & download", { exact: true }).click();
    const dl = p.waitForEvent("download");
    await figure.getByRole("button", { name: "Download data (JSON)" }).click();
    const file = await dl,
      payload = JSON.parse(await readFile(await file.path(), "utf8"));
    check(
      payload.rows.length === 26 && payload.hour === 8,
      "Download retains the full current 26-location slice",
    );
    for (const row of payload.rows) {
      const orig = expected(8, false, row.sensor_id),
        g = byId.get(row.sensor_id);
      check(
        row.movements_per_hour === orig.movements_per_hour &&
          row.latitude === g.latitude &&
          row.longitude === g.longitude &&
          row.observations === orig.observations,
        "Download retains exact saved rates, counts and original coordinates",
      );
    }
    await figure.getByLabel("Show observation and coordinate details").check();
    check(
      await figure
        .getByRole("columnheader", { name: "Observed hours in bin" })
        .isVisible(),
      "Technical details stay available in supporting information",
    );
    await figure.getByText("View data & download", { exact: true }).click();
    await figure.getByText("How to read this chart", { exact: true }).click();
    check(
      (await figure.locator(".places-guide-grid").innerText()).includes(
        "not certified historical",
      ),
      "Coordinate limitation is explicit",
    );
    const guide = await new AxeBuilder({ page: p })
      .include("#V03")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    check(
      guide.violations.length === 0,
      `Expanded reading guide accessibility: ${JSON.stringify(guide.violations)}`,
    );
    await figure.getByText("How to read this chart", { exact: true }).click();
    await fit("supporting sections closed");
    const axe = await new AxeBuilder({ page: p })
      .include("#city")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    check(
      axe.violations.length === 0,
      `Places accessibility: ${JSON.stringify(axe.violations)}`,
    );
    await p.screenshot({ path: `test-results/places/${width}-2d.png` });
    await context.close();
  }
  const animation = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "no-preference",
    }),
    p = await animation.newPage();
  await p.goto(base + "#city");
  await p.locator("#V03").scrollIntoViewIfNeeded();
  await p.locator("#V03 [data-place]").first().waitFor();
  await p
    .getByRole("button", { name: "Animated rankings", exact: true })
    .click();
  check(
    await p
      .locator(".places-race-row")
      .first()
      .evaluate((el) =>
        getComputedStyle(el).transitionDuration.includes("0.6s"),
      ),
    "Full-motion mode enables meaningful race transitions",
  );
  const before = await p.locator("#V03 input[type=range]").inputValue();
  await p
    .getByRole("button", { name: "Watch the city move", exact: true })
    .click();
  await p.waitForFunction(
    (v) => document.querySelector("#V03 input[type=range]").value !== v,
    before,
  );
  await p.getByRole("button", { name: "Pause", exact: true }).click();
  check(
    (await p.locator("#V03 input[type=range]").inputValue()) !== before,
    "Hourly playback advances actual saved profiles",
  );
  await p
    .locator("#V03")
    .getByRole("button", { name: "Reset", exact: true })
    .click();
  check(
    (await p.locator("#V03 select").inputValue()) === "41" &&
      (await p.locator("#V03 input[type=range]").inputValue()) === "17",
    "Shared reset restores the documented initial state",
  );
  await animation.close();
  const noGL = await browser.newContext();
  await noGL.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return String(type).startsWith("webgl")
        ? null
        : original.call(this, type, ...args);
    };
  });
  const fallback = await noGL.newPage();
  await fallback.goto(base + "#city");
  await fallback.locator("#V03").scrollIntoViewIfNeeded();
  await fallback
    .getByRole("button", { name: "3D activity map", exact: true })
    .click();
  await fallback.locator(".places-fallback").waitFor();
  check(
    (await fallback.locator("#V03 [data-place]").count()) === 26,
    "Unavailable WebGL returns to the real 2D map",
  );
  await noGL.close();
  check(errors.length === 0, `No browser errors: ${errors.join(";")}`);
  check(
    external.length === 0,
    `No external runtime requests: ${external.join(";")}`,
  );
  await writeFile(
    "test-results/places/report.json",
    JSON.stringify(
      { checks: checks.length, layouts, errors, external, webglFallback: true },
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
        webglFallback: true,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
