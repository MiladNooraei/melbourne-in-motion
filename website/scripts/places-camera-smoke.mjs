import { chromium } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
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
const manifest = JSON.parse(
  await readFile("public/data/v1/manifest.json", "utf8"),
);
const asset = JSON.parse(
  await readFile(
    "public/data/v1/" +
      manifest.assets.find((a) => a.id === "rhythm-locations").path,
    "utf8",
  ),
);
const table = asset.tables.hourly,
  rows = table.rows.map((r) =>
    Object.fromEntries(table.columns.map((c, i) => [c, r[i]])),
  );
const closeCamera = (a, b) =>
  ["eye", "up", "center"].every((k) =>
    ["x", "y", "z"].every((v) => Math.abs(a[k][v] - b[k][v]) < 1e-6),
  );
try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    reducedMotion: "reduce",
  });
  const p = await context.newPage();
  await p.goto("http://127.0.0.1:4173/melbourne-in-motion/#city");
  await p
    .locator("#V03")
    .evaluate((e) => e.scrollIntoView({ block: "start", behavior: "instant" }));
  await p
    .getByRole("button", { name: "Animated rankings", exact: true })
    .click();
  await p.locator('#V03 [data-rank-place="9"]').focus();
  assert(
    (await p.locator("#V03 .places-insight").innerText()).includes("Preview"),
  );
  assert.equal(
    await p.locator("#V03 .places-insight h4").innerText(),
    "Southern Cross Station",
  );
  await p.keyboard.press("Enter");
  assert.equal(await p.locator("#V03 select").inputValue(), "9");
  assert(
    (await p.locator("#V03 .places-insight").innerText()).includes(
      "Selected location",
    ),
  );
  await p.getByRole("button", { name: "3D activity map", exact: true }).click();
  await p.locator("#V03 input[type=range]").fill("12");
  await p.locator("#V03 canvas").first().waitFor();
  await p.waitForTimeout(450);
  const c = p.locator("#V03 .js-plotly-plot");
  const height = () =>
    c.evaluate((el) => {
      const i = el.data[0].customdata.indexOf(9);
      return el.data[0].z[i + 4];
    });
  assert.equal(
    await height(),
    rows.find(
      (r) => r.sensor_id === 9 && r.hour === 12 && r.is_weekend === false,
    ).movements_per_hour,
  );
  const initial = await c.evaluate((el) =>
      el._fullLayout.scene._scene.getCamera(),
    ),
    r = await c.boundingBox();
  await p.mouse.move(r.x + r.width * 0.7, r.y + r.height * 0.35);
  await p.mouse.down();
  await p.mouse.move(r.x + r.width * 0.85, r.y + r.height * 0.55, {
    steps: 15,
  });
  await p.mouse.up();
  await p.waitForTimeout(300);
  const rotated = await c.evaluate((el) =>
    el._fullLayout.scene._scene.getCamera(),
  );
  assert(!closeCamera(initial, rotated));
  await p.locator("#V03 input[type=range]").fill("17");
  await p.waitForTimeout(300);
  assert(
    closeCamera(
      await c.evaluate((el) => el._fullLayout.scene._scene.getCamera()),
      rotated,
    ),
  );
  assert.equal(
    await height(),
    rows.find(
      (r) => r.sensor_id === 9 && r.hour === 17 && r.is_weekend === false,
    ).movements_per_hour,
  );
  await p.getByRole("button", { name: "Reset camera", exact: true }).click();
  await p.waitForTimeout(100);
  assert(
    closeCamera(
      await c.evaluate((el) => el._fullLayout.scene._scene.getCamera()),
      initial,
    ),
  );
  await p
    .getByRole("button", { name: "Animated rankings", exact: true })
    .click();
  const axe = await new AxeBuilder({ page: p })
    .include("#V03")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  assert.deepEqual(axe.violations, []);
  await writeFile(
    "test-results/places/camera-keyboard-report.json",
    JSON.stringify(
      {
        status: "passed",
        keyboardPreview: true,
        keyboardSelection: true,
        controlsDuring3DLoad: true,
        exactMeanHeights: true,
        actualRotation: true,
        cameraPersistence: true,
        resetCamera: true,
        accessibilityViolations: 0,
        cameraNumericTolerance: 1e-6,
      },
      null,
      2,
    ),
  );
  console.log(
    "PASS keyboard preview/selection, control changes during 3D loading, exact saved heights, real rotation, camera persistence/reset and rankings accessibility.",
  );
} finally {
  await browser.close();
}
