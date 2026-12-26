import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [],
  errors = [];
await mkdir("test-results/chapter-one", { recursive: true });
try {
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [390, 844],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.goto("http://127.0.0.1:4173/melbourne-in-motion/#pulse");
    await p.locator("#V02 svg").waitFor();
    await p.waitForTimeout(200);
    assert.equal(
      await p.locator("#pulse .chapter-label > span").first().innerText(),
      "01",
    );
    const bounds = await p.evaluate(() => {
      const rect = (s) => {
        const r = document.querySelector(s).getBoundingClientRect();
        return { top: r.top, bottom: r.bottom };
      };
      return {
        label: rect("#pulse .chapter-label"),
        title: rect("#pulse-heading"),
        chart: rect("#V01"),
        nav: rect(".nav"),
      };
    });
    assert(bounds.label.top >= bounds.nav.bottom - 1);
    assert(bounds.label.bottom <= bounds.title.top + 1);
    if (width >= 1024)
      assert(bounds.chart.bottom <= height, "V01 fits with opening");
    const encountered = [];
    for (let i = 0; i < 65; i++) {
      const visible = await p.evaluate(() =>
        ["V01", "V02", "city"].filter((id) => {
          const r = document.getElementById(id)?.getBoundingClientRect();
          return r && r.top < innerHeight - 60 && r.bottom > 100;
        }),
      );
      for (const id of visible)
        if (!encountered.includes(id)) encountered.push(id);
      if (encountered.includes("city")) break;
      await p.mouse.move(width - 20, height / 2);
      await p.mouse.wheel(0, Math.floor(height / 2));
      await p.waitForTimeout(80);
    }
    assert.deepEqual(encountered, ["V01", "V02", "city"]);
    for (const id of ["V02"]) {
      await p
        .locator("#" + id)
        .evaluate((el) =>
          el.scrollIntoView({ block: "start", behavior: "instant" }),
        );
      await p.waitForTimeout(100);
      const r = await p.locator("#" + id).evaluate((el) => {
        const b = el.getBoundingClientRect(),
          s = el.querySelector("svg").getBoundingClientRect();
        return {
          top: b.top,
          bottom: b.bottom,
          w: s.width,
          h: s.height,
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      });
      assert(r.w > 100 && r.h > 100 && !r.overflow);
      if (width >= 1024)
        assert(r.top >= 68 && r.bottom <= height, "complete " + id + " fits");
      await p.screenshot({
        path: `test-results/chapter-one/${width}-${id}.png`,
      });
    }
    const three = p
      .locator("#V02 button")
      .filter({ hasText: /Explore in 3D|3D landscape/ });
    await three.focus();
    assert(await three.evaluate((el) => el === document.activeElement));
    await p.keyboard.press("Enter");
    await p.locator("#V02 .js-plotly-plot").waitFor({ timeout: 30000 });
    await p
      .locator("#V02 button")
      .filter({ hasText: /2D view|2D heatmap/ })
      .click();
    await p.locator("#V02 svg").waitFor();
    results.push({
      width,
      height,
      encountered,
      labelNoOverlap: true,
      threeDKeyboard: true,
    });
    await p.close();
  }
  assert.deepEqual(errors, []);
  await writeFile(
    "test-results/chapter-one/report.json",
    JSON.stringify({ results, errors }, null, 2),
  );
  console.log(JSON.stringify({ results, errors }, null, 2));
} finally {
  await browser.close();
}
