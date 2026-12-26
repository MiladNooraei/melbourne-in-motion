import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const b = await chromium.launch({ channel: "chrome", headless: true });
await mkdir("test-results/rhythms", { recursive: true });
const results = [],
  errors = [];
try {
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [820, 1180],
    [390, 844],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://127.0.0.1:4173/melbourne-in-motion/#rhythms");
    await p.locator("#V07 [data-hist-location]").first().waitFor();
    await p.waitForTimeout(200);
    await p
      .locator("#rhythms")
      .evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    await p.screenshot({ path: `test-results/rhythms/${width}-opening.png` });
    for (const n of [2, 3]) {
      if (n === 3)
        await p
          .locator("#V06")
          .getByRole("button", { name: "Add location", exact: true })
          .click();
      for (const id of ["V06", "V07"]) {
        const f = p.locator("#" + id);
        await f.evaluate((e) =>
          e.scrollIntoView({ block: "start", behavior: "instant" }),
        );
        await p.waitForTimeout(180);
        results.push(
          await f.evaluate((el) => {
            const box = el.getBoundingClientRect(),
              rail = el.querySelector(".figure-rail"),
              v = el.querySelector(".figure-visual");
            return {
              id: el.id,
              width: innerWidth,
              height: innerHeight,
              top: box.top,
              bottom: box.bottom,
              rail: [rail.clientHeight, rail.scrollHeight],
              visual: [v.clientHeight, v.scrollHeight],
              overflow: document.documentElement.scrollWidth > innerWidth + 1,
            };
          }),
        );
        await p.screenshot({
          path: `test-results/rhythms/${width}-${id}-${n}.png`,
        });
        if (id === "V07") {
          await f.screenshot({
            path: `test-results/rhythms/${width}-V07-${n}-full-figure.png`,
          });
          const zoom = f.getByRole("button", {
            name: "Zoom to data",
            exact: true,
          });
          await zoom.click();
          await f.screenshot({
            path: `test-results/rhythms/${width}-V07-${n}-zoom-figure.png`,
          });
          await zoom.click();
        }
      }
    }
    await p.locator("#V06").getByLabel("V06 location 3").selectOption("117");
    await p
      .locator("#V06")
      .getByRole("button", { name: "Through the years", exact: true })
      .click();
    await p
      .locator("#V06")
      .evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    await p.waitForTimeout(120);
    await p.screenshot({
      path: `test-results/rhythms/${width}-annual-context.png`,
    });
    await p
      .locator("#V06")
      .getByRole("button", { name: "Daily rhythms", exact: true })
      .click();
    await p
      .locator("#V06")
      .getByRole("button", { name: "Weekends", exact: true })
      .click();
    await p
      .locator("#V06")
      .getByRole("button", { name: "Movements per hour", exact: true })
      .click();
    for (const id of ["V06", "V07"]) {
      await p
        .locator("#" + id)
        .evaluate((e) =>
          e.scrollIntoView({ block: "start", behavior: "instant" }),
        );
      await p.waitForTimeout(120);
      await p.screenshot({
        path: `test-results/rhythms/${width}-${id}-weekend.png`,
      });
    }
    await p.close();
  }
  await writeFile(
    "test-results/rhythms/visual-report.json",
    JSON.stringify({ results, errors }, null, 2),
  );
  console.log(JSON.stringify({ results, errors }, null, 2));
} finally {
  await b.close();
}
