import { chromium } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
const out = "test-results/final-qa",
  base = "http://127.0.0.1:4173/melbourne-in-motion/";
if (process.argv.includes("--wait-for-suite")) {
  for (;;) {
    try {
      const r = JSON.parse(await readFile(`${out}/existing-suite.json`));
      if (r.length === 12) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 2000));
  }
}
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
const samples = [];
const percentile = (x, p) => {
  const a = [...x].sort((a, b) => a - b);
  return a[Math.min(a.length - 1, Math.floor(a.length * p))] ?? null;
};
try {
  for (const mode of ["desktop-local", "mobile-constrained"])
    for (let run = 1; run <= 3; run++) {
      console.log(`MEASURE ${mode} ${run}/3`);
      const c = await browser.newContext({
          viewport:
            mode === "desktop-local"
              ? { width: 1440, height: 900 }
              : { width: 390, height: 844 },
          reducedMotion: "reduce",
        }),
        p = await c.newPage(),
        cdp = await c.newCDPSession(p);
      await cdp.send("Network.enable");
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      await cdp.send("Performance.enable");
      if (mode === "mobile-constrained") {
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        await cdp.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 150,
          downloadThroughput: 200000,
          uploadThroughput: 93750,
          connectionType: "cellular4g",
        });
      }
      await p.addInitScript(() => {
        window.__lab = { lcp: [], cls: [], long: [], events: [] };
        for (const [type, key] of [
          ["largest-contentful-paint", "lcp"],
          ["layout-shift", "cls"],
          ["longtask", "long"],
          ["event", "events"],
        ]) {
          try {
            new PerformanceObserver((list) => {
              for (const e of list.getEntries())
                window.__lab[key].push({
                  start: e.startTime,
                  duration: e.duration,
                  value: e.value,
                  hadRecentInput: e.hadRecentInput,
                  interactionId: e.interactionId,
                  size: e.size,
                });
            }).observe({ type, buffered: true, durationThreshold: 16 });
          } catch {}
        }
      });
      const response = await p.goto(base, { waitUntil: "load" });
      await p.locator("#intro-heading").waitFor();
      await p.waitForLoadState("networkidle");
      await p.waitForTimeout(350);
      const d = await p.evaluate(() => {
        const n = performance.getEntriesByType("navigation")[0],
          resources = performance.getEntriesByType("resource");
        return {
          navigation: {
            ttfb: n.responseStart - n.requestStart,
            domContentLoaded: n.domContentLoadedEventEnd,
            load: n.loadEventEnd,
          },
          fcp: performance.getEntriesByName("first-contentful-paint")[0]
            ?.startTime,
          lcp: window.__lab.lcp.at(-1)?.start,
          cls: window.__lab.cls
            .filter((s) => !s.hadRecentInput)
            .reduce((n, s) => n + s.value, 0),
          longTasks: window.__lab.long,
          resources: resources.map((r) => ({
            path: new URL(r.name).pathname,
            duration: r.duration,
            start: r.startTime,
            transfer: r.transferSize,
            encoded: r.encodedBodySize,
          })),
          heap: performance.memory
            ? {
                used: performance.memory.usedJSHeapSize,
                total: performance.memory.totalJSHeapSize,
              }
            : null,
        };
      });
      const row = {
        mode,
        run,
        http: response.status(),
        ...d,
        transferredBytes: d.resources.reduce((n, r) => n + r.transfer, 0),
        encodedResourceBytes: d.resources.reduce((n, r) => n + r.encoded, 0),
        plotlyInitiallyRequested: d.resources.some((r) =>
          /mesh-.*\.js|Plot3D-.*\.js|Places3D-.*\.js/.test(r.path),
        ),
      };
      samples.push(row);
      await c.close();
    }
  const c = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "no-preference",
    }),
    p = await c.newPage(),
    cdp = await c.newCDPSession(p),
    requestCounts = {};
  p.on("request", (r) => {
    const path = new URL(r.url()).pathname;
    requestCounts[path] = (requestCounts[path] ?? 0) + 1;
  });
  await cdp.send("Performance.enable");
  await p.goto(base);
  await p.locator("#intro-heading").waitFor();
  const heap = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    const v = await cdp.send("Performance.getMetrics");
    return {
      jsHeapUsedBytes: v.metrics.find((m) => m.name === "JSHeapUsedSize")
        ?.value,
      dom: await cdp.send("Memory.getDOMCounters"),
    };
  };
  const memory = { initial: await heap() };
  for (const id of [
    "pulse",
    "city",
    "plateau",
    "rhythms",
    "night",
    "commercial",
    "extraordinary",
    "methods",
  ]) {
    await p
      .locator("#" + id)
      .evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
    await p
      .locator("#" + id + " figure")
      .first()
      .waitFor();
  }
  await p.waitForLoadState("networkidle");
  memory.all2d = await heap();
  const externalLinks = [
    ...new Set(
      await p
        .locator('a[href^="http"]')
        .evaluateAll((es) => es.map((e) => e.href)),
    ),
  ];
  await p
    .locator("#V03")
    .evaluate((e) => e.scrollIntoView({ block: "start", behavior: "instant" }));
  await p
    .locator("#V03")
    .getByRole("button", { name: "Animated rankings", exact: true })
    .click();
  await p
    .locator("#V03")
    .getByRole("button", { name: "Watch the city move", exact: true })
    .click();
  const frames = await p.evaluate(
    () =>
      new Promise((resolve) => {
        const start = performance.now(),
          gaps = [];
        let previous = start;
        function frame(now) {
          gaps.push(now - previous);
          previous = now;
          if (now - start >= 6000) resolve(gaps);
          else requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      }),
  );
  await p
    .locator("#V03")
    .getByRole("button", { name: "Pause", exact: true })
    .click();
  const clicks = [];
  for (let i = 0; i < 12; i++) {
    const label = i % 2 ? "Evening rush" : "Morning commute";
    const ms = await p
      .locator("#V03")
      .getByRole("button", { name: label, exact: true })
      .evaluate(
        (e) =>
          new Promise((resolve) => {
            const start = performance.now();
            e.click();
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve(performance.now() - start)),
            );
          }),
      );
    clicks.push(ms);
  }
  await p
    .locator("#V03")
    .getByRole("button", { name: "3D activity map", exact: true })
    .click();
  await p.locator("#V03 canvas").first().waitFor({ timeout: 45000 });
  memory.in3d = await heap();
  for (let i = 0; i < 4; i++) {
    await p
      .locator("#V03")
      .getByRole("button", { name: "2D map", exact: true })
      .click();
    await p
      .locator("#V03")
      .getByRole("button", { name: "3D activity map", exact: true })
      .click();
    await p.locator("#V03 canvas").first().waitFor();
  }
  await p
    .locator("#V03")
    .getByRole("button", { name: "2D map", exact: true })
    .click();
  memory.after4cycles = await heap();
  const metadata = await p.evaluate(() => ({
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.content,
    language: document.documentElement.lang,
    viewport: document.querySelector('meta[name="viewport"]')?.content,
    h1: document.querySelectorAll("h1").length,
    headings: [...document.querySelectorAll("h1,h2,h3")].map((e) => ({
      level: e.tagName,
      text: e.textContent,
    })),
    baseAssetPaths: [
      ...document.querySelectorAll("script[src],link[href]"),
    ].map((e) => e.src ?? e.href),
  }));
  const result = {
    environment: {
      browser: browser.version(),
      device:
        "Headless local Chrome; fresh browser contexts, disabled network cache",
      desktop: "1440×900, unthrottled loopback",
      mobile:
        "390×844, 4× CPU throttle, 150ms latency, 1.6 Mbit/s down, 0.75 Mbit/s up; local preview response compression only",
      lighthouse: "CLI/package unavailable; no Lighthouse scores are claimed",
      limits:
        "Lab timings, not real-user Core Web Vitals or field INP. Software WebGL is not a prediction of physical-device GPU performance.",
    },
    samples,
    summary: ["desktop-local", "mobile-constrained"].map((mode) => {
      const a = samples.filter((s) => s.mode === mode);
      return {
        mode,
        medianFcpMs: percentile(
          a.map((s) => s.fcp),
          0.5,
        ),
        medianLcpMs: percentile(
          a.map((s) => s.lcp),
          0.5,
        ),
        maxCls: Math.max(...a.map((s) => s.cls)),
        medianTransferBytes: percentile(
          a.map((s) => s.transferredBytes),
          0.5,
        ),
        maxLongTaskMs: Math.max(
          0,
          ...a.flatMap((s) => s.longTasks.map((t) => t.duration)),
        ),
        plotlyInitiallyRequested: a.some((s) => s.plotlyInitiallyRequested),
      };
    }),
    playback: {
      durationMs: 6000,
      rafMedianMs: percentile(frames, 0.5),
      rafP95Ms: percentile(frames, 0.95),
      gapsOver50ms: frames.filter((n) => n > 50).length,
      frames: frames.length,
      controlClickToTwoFramesMedianMs: percentile(clicks, 0.5),
      controlClickToTwoFramesMaxMs: Math.max(...clicks),
    },
    memory,
    requestCounts,
    duplicateRequests: Object.entries(requestCounts).filter(([, n]) => n > 1),
    externalLinks,
    metadata,
  };
  await writeFile(`${out}/performance.json`, JSON.stringify(result, null, 2));
  console.log(
    JSON.stringify(
      {
        summary: result.summary,
        playback: result.playback,
        memory,
        duplicateRequests: result.duplicateRequests,
        externalLinks: externalLinks.length,
      },
      null,
      2,
    ),
  );
  await c.close();
} finally {
  await browser.close();
}
