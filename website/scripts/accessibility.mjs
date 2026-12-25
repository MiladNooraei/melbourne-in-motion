import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { writeFile, mkdir } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [];
try {
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 390, height: 844 },
  ]) {
    const context = await browser.newContext({
      viewport,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/melbourne-in-motion/");
    await page.locator(".hero-clock svg").waitFor();
    for (const id of [
      "intro",
      "pulse",
      "city",
      "plateau",
      "rhythms",
      "night",
      "commercial",
      "extraordinary",
      "methods",
    ]) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      if (id !== "intro") await page.locator(`#${id} figure`).first().waitFor();
      // Whole-document axe checks include landmarks plus mounted chart controls.
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      results.push({
        viewport,
        chapter: id,
        violations: result.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          description: v.description,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        })),
        incomplete: result.incomplete.map((v) => ({
          id: v.id,
          description: v.description,
        })),
      });
    }
    await context.close();
  }
  await mkdir("test-results", { recursive: true });
  const count = results.reduce((s, r) => s + r.violations.length, 0);
  await writeFile(
    "test-results/accessibility.json",
    JSON.stringify(
      {
        status: count ? "failed" : "passed",
        violation_count: count,
        results,
        scope:
          "Automated axe checks on local Chrome at 1440×1000 and 390×844. This does not replace assistive-technology or real-device testing.",
      },
      null,
      2,
    ) + "\n",
  );
  if (count)
    throw Error(
      `${count} accessibility findings; see test-results/accessibility.json`,
    );
  console.log(
    `PASS ${results.length} automated chapter/viewport accessibility scans`,
  );
} finally {
  await browser.close();
}
