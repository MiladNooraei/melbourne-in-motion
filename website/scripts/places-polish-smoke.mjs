import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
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
const results = [];
try {
  const c = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    }),
    p = await c.newPage();
  await p.goto("http://127.0.0.1:4173/melbourne-in-motion/#city");
  const f = p.locator("#V03");
  await f.locator("[data-place]").first().waitFor();
  await p
    .locator("#city")
    .evaluate((e) => e.scrollIntoView({ block: "start", behavior: "instant" }));
  assert.match(
    await p.locator(".city-opening-finding").innerText(),
    /Five locations\. One changing leader\./,
  );
  assert.equal(await f.locator(".places-map-credit").count(), 1);
  await p.getByRole("button", { name: "3D activity map", exact: true }).click();
  await f.locator("canvas").first().waitFor();
  await p.waitForTimeout(700);
  const chart = f.locator(".js-plotly-plot");
  for (const weekend of [false, true]) {
    await f
      .getByRole("button", {
        name: weekend ? "Weekends" : "Weekdays",
        exact: true,
      })
      .click();
    for (const preset of [
      "Morning commute",
      "Midday",
      "Evening rush",
      "Late night",
    ]) {
      await f.getByRole("button", { name: preset, exact: true }).click();
      await p.waitForTimeout(200);
      const d = await chart.evaluate((el) => ({
        range: el.layout.scene.zaxis.range,
        ids: el.data[0].customdata,
        x: el.data[0].x,
        y: el.data[0].y,
        faces: el._fullData[0].facecolor,
      }));
      assert.deepEqual(d.range, [0, 4200]);
      assert.equal(Math.abs(d.x[1] - d.x[0]), 76);
      assert.equal(Math.abs(d.y[2] - d.y[0]), 76);
      assert.equal(d.faces.filter((c) => c === "#F5B85A").length, 12);
      await p.screenshot({
        path: `test-results/places/polish-${weekend ? "weekend" : "weekday"}-${preset.toLowerCase().replaceAll(" ", "-")}.png`,
      });
      results.push({
        weekend,
        preset,
        fixedVerticalScale: true,
        columnWidth: 76,
        selectedGoldFaces: 12,
      });
    }
  }
  await f
    .getByRole("button", { name: "Animated rankings", exact: true })
    .click();
  assert.equal(await f.locator(".places-map-credit").count(), 0);
  await f.getByRole("button", { name: "2D map", exact: true }).click();
  assert.equal(await f.locator(".places-map-credit").count(), 1);
  await writeFile(
    "test-results/places/polish-report.json",
    JSON.stringify(
      { status: "passed", profiles: results, attributionOnlyOnMaps: true },
      null,
      2,
    ),
  );
  console.log(
    "PASS eight 3D profiles, 76m glyphs, fixed scale, gold selection and conditional map attribution.",
  );
} finally {
  await browser.close();
}
