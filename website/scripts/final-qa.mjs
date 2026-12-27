import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
const base = "http://127.0.0.1:4173/melbourne-in-motion/",
  out = "test-results/final-qa";
await mkdir(out, { recursive: true });
const chapters = [
  "intro",
  "pulse",
  "city",
  "plateau",
  "rhythms",
  "night",
  "commercial",
  "extraordinary",
  "methods",
];
const findings = [],
  layouts = [],
  accessibility = [],
  requests = [],
  errors = [],
  screenshots = [],
  labels = [];
const b = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--enable-webgl",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  for (const [width, height] of [
    [320, 740],
    [375, 812],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    console.log(`REVIEW ${width}×${height}`);
    const c = await b.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
        hasTouch: width < 1024,
      }),
      p = await c.newPage();
    p.on("pageerror", (e) => errors.push({ width, error: e.message }));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push({ width, error: m.text() });
    });
    p.on("response", (r) =>
      requests.push({ width, url: r.url(), status: r.status() }),
    );
    await p.goto(base);
    await p.locator("#intro-heading").waitFor();
    await p.evaluate(() => document.fonts.ready);
    async function scan(selector, kind) {
      const result = await p.locator(selector).evaluate((el) => {
        const box = el.getBoundingClientRect(),
          nav = document.querySelector(".nav").getBoundingClientRect();
        const insideScroller = (e) => {
          let n = e.parentElement;
          while (n && n !== el) {
            if (
              ["auto", "scroll", "hidden", "clip"].includes(
                getComputedStyle(n).overflowX,
              )
            )
              return true;
            n = n.parentElement;
          }
          return false;
        };
        const outside = [...el.querySelectorAll("*")]
          .filter(
            (e) =>
              e.checkVisibility() &&
              !e.closest("details:not([open])") &&
              !insideScroller(e) &&
              e.getBoundingClientRect().width > 0 &&
              (e.getBoundingClientRect().right > innerWidth + 1 ||
                e.getBoundingClientRect().left < -1),
          )
          .map((e) => ({
            tag: e.tagName,
            cls: e.getAttribute("class"),
            right: +e.getBoundingClientRect().right.toFixed(2),
            left: +e.getBoundingClientRect().left.toFixed(2),
            text: e.textContent?.slice(0, 65),
          }));
        const selectLabels = [...el.querySelectorAll("select")]
          .filter((e) => e.checkVisibility())
          .map((e) => {
            const style = getComputedStyle(e),
              ctx = document.createElement("canvas").getContext("2d");
            ctx.font = style.font;
            const text = e.selectedOptions[0]?.textContent ?? "",
              available =
                e.clientWidth -
                parseFloat(style.paddingLeft) -
                parseFloat(style.paddingRight) -
                24;
            return {
              label:
                e.getAttribute("aria-label") ??
                e.closest("label")?.textContent?.slice(0, 45),
              text,
              available: Math.round(available),
              needed: Math.round(ctx.measureText(text).width),
              truncated: ctx.measureText(text).width > available + 1,
            };
          });
        const visual = el.querySelector(".figure-visual"),
          rail = el.querySelector(".figure-rail");
        return {
          box: {
            top: box.top,
            bottom: box.bottom,
            width: box.width,
            height: box.height,
          },
          navBottom: nav.bottom,
          pageWidth: document.documentElement.scrollWidth,
          viewportWidth: innerWidth,
          outside: outside.slice(0, 30),
          selectLabels,
          visual: visual ? [visual.clientHeight, visual.scrollHeight] : null,
          rail: rail ? [rail.clientHeight, rail.scrollHeight] : null,
        };
      });
      layouts.push({ width, height, selector, kind, ...result });
      labels.push(
        ...result.selectLabels
          .filter((s) => s.truncated)
          .map((s) => ({ width, selector, ...s })),
      );
      if (result.pageWidth > width + 1)
        findings.push({
          width,
          selector,
          issue: "page horizontal overflow",
          value: result.pageWidth,
        });
      if (result.outside.length)
        findings.push({
          width,
          selector,
          issue: "content beyond viewport",
          nodes: result.outside,
        });
    }
    for (const id of chapters) {
      const chapter = p.locator("#" + id);
      await chapter.evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      if (id !== "intro")
        await p
          .locator("#" + id + " figure")
          .first()
          .waitFor();
      await p.waitForTimeout(90);
      await chapter.evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      await scan("#" + id, "chapter");
      const path = `${out}/${width}-chapter-${id}.png`;
      await p.screenshot({ path });
      screenshots.push({ width, kind: "chapter", id, path });
    }
    if ((await p.locator('figure[id^="V"]').count()) !== 14)
      findings.push({ width, issue: "not all 14 figures mounted" });
    for (let n = 1; n <= 14; n++) {
      const id = "V" + String(n).padStart(2, "0"),
        f = p.locator("#" + id);
      await f.evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      await p.waitForTimeout(80);
      await scan("#" + id, "figure");
      const path = `${out}/${width}-${id}.png`;
      await f.screenshot({ path });
      screenshots.push({ width, kind: "figure", id, path });
      if (width < 1024) {
        const v = f.locator(".figure-visual");
        if (await v.count())
          await v.screenshot({ path: `${out}/${width}-${id}-visual.png` });
      }
    }
    await p
      .locator("#closing")
      .evaluate((e) =>
        e.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    await scan("#closing", "footer");
    await p.screenshot({ path: `${out}/${width}-footer.png` });
    await p.locator("#closing .footer-title").focus();
    await p.keyboard.press("Enter");
    await p.waitForTimeout(80);
    await scan("#intro", "return-to-top");
    const a = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    accessibility.push({
      width,
      violations: a.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      })),
      incomplete: a.incomplete.map((v) => ({
        id: v.id,
        nodes: v.nodes.length,
      })),
    });
    const anchors = await p
      .locator('a[href^="#"]')
      .evaluateAll((es) =>
        es
          .filter((e) => !document.getElementById(e.hash.slice(1)))
          .map((e) => e.hash),
      );
    if (anchors.length)
      findings.push({ width, issue: "unresolved internal anchors", anchors });
    await c.close();
    await writeFile(
      `${out}/responsive.json`,
      JSON.stringify(
        {
          baseline: "20a7449",
          layouts,
          findings,
          labels,
          accessibility,
          errors,
          failedResponses: requests.filter((r) => r.status >= 400),
          externalRequests: requests.filter((r) => !r.url.startsWith(base)),
          screenshots,
        },
        null,
        2,
      ),
    );
  }
  if (
    findings.length ||
    errors.length ||
    requests.some((r) => r.status >= 400 || !r.url.startsWith(base)) ||
    accessibility.some((a) => a.violations.length)
  )
    process.exitCode = 1;
  console.log(
    JSON.stringify(
      {
        layouts: layouts.length,
        reviewFindings: findings.length,
        truncatedSelectedLabels: labels.length,
        axeViolations: accessibility.reduce(
          (n, r) => n + r.violations.length,
          0,
        ),
        errors: errors.length,
        failedResponses: requests.filter((r) => r.status >= 400).length,
      },
      null,
      2,
    ),
  );
} finally {
  await b.close();
}
