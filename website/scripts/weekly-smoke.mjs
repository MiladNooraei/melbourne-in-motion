import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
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
const errors = [],
  results = [];
await mkdir("test-results/weekly", { recursive: true });
const base = "http://127.0.0.1:4173/melbourne-in-motion/";
const m = JSON.parse(await readFile("public/data/v1/manifest.json", "utf8"));
const get = async (id) =>
  JSON.parse(
    await readFile(
      "public/data/v1/" + m.assets.find((a) => a.id === id).path,
      "utf8",
    ),
  );
const net = await get("rhythm-network"),
  local = await get("rhythm-locations");
const decode = (a) =>
  a.tables.weekly.rows.map((r) =>
    Object.fromEntries(a.tables.weekly.columns.map((c, i) => [c, r[i]])),
  );
const network = decode(net),
  locations = decode(local);
try {
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [390, 844],
  ]) {
    const ctx = await browser.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
        acceptDownloads: true,
      }),
      p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.goto(base + "#pulse");
    await p.locator("#V02 svg").waitFor();
    await p
      .locator("#V02")
      .evaluate((e) =>
        e.scrollIntoView({ behavior: "instant", block: "start" }),
      );
    async function fit(state) {
      await p.waitForTimeout(150);
      const r = await p.locator("#V02").evaluate((el) => {
        const b = el.getBoundingClientRect(),
          rail = el.querySelector(".figure-rail"),
          plot = el.querySelector(".weekly-plot");
        return {
          top: b.top,
          bottom: b.bottom,
          rail: [rail.clientHeight, rail.scrollHeight],
          plot: [plot.clientHeight, plot.scrollHeight],
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      });
      assert(!r.overflow);
      if (width >= 1024) {
        assert(r.top >= 68 && r.bottom <= height - 4, JSON.stringify(r));
        assert(r.rail[1] <= r.rail[0] + 3, JSON.stringify(r));
        assert(r.plot[1] <= r.plot[0] + 3, JSON.stringify(r));
      }
      results.push({ width, height, state, ...r });
    }
    await fit("2D");
    const introPeak = network.reduce((a, b) =>
      b.profile_percent > a.profile_percent ? b : a,
    );
    assert(
      (await p.locator(".weekly-finding").innerText()).includes(
        [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ][introPeak.dow - 1],
      ),
    );
    for (const label of [
      "Busiest hour",
      "Quietest hour",
      "Morning rush",
      "Weekend evenings",
    ]) {
      const button = p
        .locator("#V02")
        .getByRole("button", { name: label, exact: true });
      await button.focus();
      const tip = p.locator(
        "#" + (await button.getAttribute("aria-describedby")),
      );
      assert(await tip.isVisible());
      assert((await tip.innerText()).length > 20);
      await p.keyboard.press("Escape");
      assert(!(await tip.isVisible()));
    }

    assert.equal(await p.locator("#V02 [data-cell]").count(), 168);
    assert.equal(await p.locator("#V02 details").count(), 2);
    for (const [label, filter, quiet] of [
      ["Busiest hour", () => true, false],
      ["Quietest hour", () => true, true],
      ["Morning rush", (r) => r.dow <= 5 && r.hour >= 7 && r.hour < 10, false],
      ["Weekend evenings", (r) => r.dow >= 6 && r.hour >= 18, false],
    ]) {
      const r = network
        .filter(filter)
        .reduce((a, b) =>
          (
            quiet
              ? b.profile_percent < a.profile_percent
              : b.profile_percent > a.profile_percent
          )
            ? b
            : a,
        );
      await p
        .locator("#V02")
        .getByRole("button", { name: label, exact: true })
        .click();
      assert.equal(
        await p.locator("#V02 select").nth(1).inputValue(),
        String(r.dow),
      );
      assert.equal(
        await p.locator("#V02 select").nth(2).inputValue(),
        String(r.hour),
      );
      assert(
        (await p.locator(".weekly-insight").innerText()).includes(
          r.profile_percent.toFixed(2) + "%",
        ),
      );
      const average =
        network.reduce((sum, r) => sum + r.profile_percent, 0) / 168;
      assert.equal(
        await p.locator(".weekly-comparison b").innerText(),
        (r.profile_percent / average).toFixed(2) + "×",
      );
      await fit(label);
    }
    await p
      .locator("#V02")
      .getByRole("button", { name: "Release selection" })
      .click();
    if (width >= 1024) {
      await p.locator('[data-cell="1-8"]').hover();
      assert((await p.locator(".weekly-insight").innerText()).includes("8 AM"));
      await p.locator('[data-cell="1-8"]').click();
      await p.locator('[data-cell="7-0"]').hover();
      assert((await p.locator(".weekly-insight").innerText()).includes("8 AM"));
    }
    const focus = p.locator('#V02 [data-cell][tabindex="0"]');
    await focus.focus();
    await p.keyboard.press("ArrowRight");
    await p.keyboard.press("Enter");
    await p.locator("#V02 select").first().selectOption("9");
    await p.waitForTimeout(200);
    const chosen = locations.filter((r) => r.sensor_id === 9);
    await p
      .locator("#V02")
      .getByRole("button", { name: "Busiest hour", exact: true })
      .click();
    const best = chosen.reduce((a, b) =>
      b.profile_percent > a.profile_percent ? b : a,
    );
    assert(
      (await p.locator(".weekly-insight").innerText()).includes(
        best.profile_percent.toFixed(2) + "%",
      ),
    );
    assert(
      (await p.locator(".weekly-finding").innerText()).includes(
        [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ][best.dow - 1],
      ),
    );
    for (const [label, filter, quiet] of [
      ["Busiest hour", () => true, false],
      ["Quietest hour", () => true, true],
      ["Morning rush", (r) => r.dow <= 5 && r.hour >= 7 && r.hour < 10, false],
      ["Weekend evenings", (r) => r.dow >= 6 && r.hour >= 18, false],
    ]) {
      const expected = chosen
        .filter(filter)
        .reduce((a, b) =>
          (
            quiet
              ? b.profile_percent < a.profile_percent
              : b.profile_percent > a.profile_percent
          )
            ? b
            : a,
        );
      await p
        .locator("#V02")
        .getByRole("button", { name: label, exact: true })
        .click();
      assert.equal(
        await p.locator("#V02 select").nth(1).inputValue(),
        String(expected.dow),
      );
      assert.equal(
        await p.locator("#V02 select").nth(2).inputValue(),
        String(expected.hour),
      );
      await fit("local " + label);
    }
    await p
      .locator("#V02")
      .getByRole("button", { name: "Busiest hour", exact: true })
      .click();
    await p
      .locator("#V02")
      .getByRole("button", { name: "3D landscape ↗" })
      .click();
    await p.locator("#V02 .js-plotly-plot").waitFor();
    await p.waitForTimeout(500);
    await fit("3D");
    const outline = await p.locator("#V02 .js-plotly-plot").evaluate((el) => ({
      mode: el.data[1].mode,
      points: el.data[1].x.length,
      maxZ: Math.max(...el.data[1].z.filter((v) => v !== null)),
      days: el.layout.scene.yaxis.ticktext,
      hours: el.layout.scene.xaxis.ticktext,
    }));
    assert.equal(outline.mode, "lines+markers");
    assert.equal(outline.points, 36);
    assert.equal(outline.maxZ, best.profile_percent);
    assert.equal(outline.days.length, 7);
    assert.deepEqual(outline.hours, ["12 AM", "6 AM", "12 PM", "6 PM"]);

    assert.equal(
      await p.locator("#V02 select").nth(1).inputValue(),
      String(best.dow),
    );
    if (width === 1280) {
      const chart = p.locator("#V02 .js-plotly-plot");
      await chart.evaluate((el) => {
        el.on("plotly_click", (e) => {
          if (e.points?.[0]?.customdata)
            el.dataset.clicked = JSON.stringify(e.points[0].customdata);
        });
        el.on("plotly_hover", (e) => {
          if (e.points?.[0]?.customdata)
            el.dataset.hit = JSON.stringify(e.points[0].customdata);
        });
      });
      const box = await chart.boundingBox();
      let hit;
      for (let y = 0.25; y < 0.8 && !hit; y += 0.1) {
        for (let x = 0.25; x < 0.8 && !hit; x += 0.1) {
          await chart.evaluate((el) => delete el.dataset.hit);
          await p.mouse.move(box.x + box.width * x, box.y + box.height * y);
          await p.waitForTimeout(200);
          const raw = await chart.getAttribute("data-hit");
          if (raw) hit = JSON.parse(raw);
        }
      }
      assert(hit, "Actual WebGL pointer hit returns a day/hour bin");
      await chart.evaluate((el) => {
        el.dataset.selectionRendered = "false";
        el.once("plotly_afterplot", () => {
          el.dataset.selectionRendered = "true";
        });
      });
      await p.mouse.down();
      await p.mouse.up();
      await p.waitForFunction(
        () =>
          document.querySelector("#V02 .js-plotly-plot")?.dataset
            .selectionRendered === "true",
      );
      assert.equal(
        await p.locator("#V02 select").nth(1).inputValue(),
        String(hit[0]),
      );
      assert.equal(
        await p.locator("#V02 select").nth(2).inputValue(),
        String(hit[1]),
      );
      const before = await chart.evaluate((el) =>
        JSON.stringify(el._fullLayout.scene._scene.getCamera()),
      );
      await p.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
      await p.waitForTimeout(200);
      await p.mouse.down();
      await p.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.7, {
        steps: 20,
      });
      await p.mouse.up();
      await p.waitForTimeout(200);
      assert.notEqual(
        await chart.evaluate((el) =>
          JSON.stringify(el._fullLayout.scene._scene.getCamera()),
        ),
        before,
        "Actual drag rotates the camera",
      );
    }
    await p
      .locator("#V02")
      .getByRole("button", { name: "Top view", exact: true })
      .click();
    await p.waitForTimeout(150);
    // Exercise the same Plotly event payloads delivered by WebGL hit-testing.
    await p
      .locator("#V02 .js-plotly-plot")
      .evaluate((el) =>
        el.emit("plotly_click", { points: [{ customdata: [2, 9] }] }),
      );
    assert.equal(await p.locator("#V02 select").nth(1).inputValue(), "2");
    assert.equal(await p.locator("#V02 select").nth(2).inputValue(), "9");
    await p
      .locator("#V02")
      .getByRole("button", { name: "Release selection" })
      .click();
    await p.waitForTimeout(80);
    await p
      .locator("#V02 .js-plotly-plot")
      .evaluate((el) =>
        el.emit("plotly_hover", { points: [{ customdata: [4, 12] }] }),
      );
    await p.waitForFunction(() =>
      document
        .querySelector(".weekly-insight")
        ?.textContent.includes("Thursday"),
    );
    await p
      .locator("#V02 .js-plotly-plot")
      .evaluate((el) => el.emit("plotly_unhover", {}));
    await p.screenshot({ path: `test-results/weekly/${width}-3d.png` });
    await p
      .locator("#V02")
      .getByRole("button", { name: "2D heatmap", exact: true })
      .click();
    await p.locator("#V02 svg").waitFor();
    await p.locator("#V02 summary").first().click();
    const dl = p.waitForEvent("download");
    await p
      .locator("#V02")
      .getByRole("button", { name: "Download data (JSON)" })
      .click();
    const downloaded = await dl;
    const payload = JSON.parse(await readFile(await downloaded.path(), "utf8"));
    assert.deepEqual(payload.rows, chosen);
    await p.locator("#V02 summary").first().click();
    await p
      .locator("#V02")
      .getByText("How to read this chart", { exact: true })
      .click();
    assert.deepEqual(
      await p.locator(".weekly-guide-grid h4").allTextContents(),
      ["Understanding the chart", "Data & coverage", "Source & limitations"],
    );
    const columns = await p
      .locator(".weekly-guide-grid > div")
      .evaluateAll((es) =>
        es.map((e) => {
          const r = e.getBoundingClientRect();
          return { x: r.x, y: r.y };
        }),
      );
    if (width >= 1024)
      assert(columns[0].x < columns[1].x && columns[1].x < columns[2].x);
    else assert(columns[0].y < columns[1].y && columns[1].y < columns[2].y);
    const guideAxe = await new AxeBuilder({ page: p })
      .include("#V02")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    assert.deepEqual(guideAxe.violations, []);
    await p
      .locator("#V02")
      .getByText("How to read this chart", { exact: true })
      .click();
    const axe = await new AxeBuilder({ page: p })
      .include("#V02")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    assert.deepEqual(axe.violations, []);
    await p.screenshot({ path: `test-results/weekly/${width}-2d.png` });
    await ctx.close();
  }
  const c = await browser.newContext();
  await c.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (String(type).startsWith("webgl")) return null;
      return original.call(this, type, ...args);
    };
  });
  const p = await c.newPage();
  await p.goto(base + "#pulse");
  await p.locator("#V02").scrollIntoViewIfNeeded();
  await p
    .locator("#V02")
    .getByRole("button", { name: "3D landscape ↗" })
    .click();
  await p.locator(".weekly-fallback").waitFor();
  await p.locator("#V02 svg").waitFor();
  await c.close();
  assert.deepEqual(errors, []);
  await writeFile(
    "test-results/weekly/report.json",
    JSON.stringify({ results, errors, webglFallback: true }, null, 2),
  );
  console.log(
    JSON.stringify(
      { states: results.length, errors, webglFallback: true },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
