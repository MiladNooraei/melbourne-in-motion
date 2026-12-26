import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome", headless: true });
await mkdir("test-results/history", { recursive: true });
const layouts = [],
  errors = [];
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
      }),
      p = await context.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://127.0.0.1:4173/melbourne-in-motion/#plateau");
    await p.locator("#V05 [data-effect-id]").first().waitFor();
    await p
      .locator("#plateau")
      .evaluate((el) =>
        el.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    await p.waitForTimeout(180);
    await p.screenshot({ path: `test-results/history/${width}-opening.png` });
    for (const id of ["V04", "V05"]) {
      const f = p.locator("#" + id);
      await f.evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      await p.waitForTimeout(200);
      layouts.push(
        await f.evaluate((el) => {
          const b = el.getBoundingClientRect(),
            rail = el.querySelector(".figure-rail"),
            v = el.querySelector(".figure-visual");
          return {
            id: el.id,
            width: innerWidth,
            height: innerHeight,
            top: b.top,
            bottom: b.bottom,
            rail: [rail.clientHeight, rail.scrollHeight],
            visual: [v.clientHeight, v.scrollHeight],
            overflow: document.documentElement.scrollWidth > innerWidth + 1,
          };
        }),
      );
      await p.screenshot({ path: `test-results/history/${width}-${id}.png` });
    }
    await context.close();
  }
  await writeFile(
    "test-results/history/visual-layout.json",
    JSON.stringify({ layouts, errors }, null, 2),
  );
  console.log(JSON.stringify({ layouts, errors }, null, 2));
} finally {
  await browser.close();
}
