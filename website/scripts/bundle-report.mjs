import { readFile, readdir, stat, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
const files = await readdir("dist/assets");
const assets = [];
for (const name of files.sort()) {
  const bytes = await readFile(`dist/assets/${name}`);
  assets.push({
    name,
    bytes: bytes.length,
    gzip_bytes: gzipSync(bytes, { level: 9 }).length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  });
}
const html = await readFile("dist/index.html");
const main = assets.find((a) => /^index-.*\.js$/.test(a.name));
const engine = assets.find((a) => /^mesh-.*\.js$/.test(a.name));
const adapter = assets.find((a) => /^Plot3D-.*\.js$/.test(a.name));
const css = assets.find((a) => /^index-.*\.css$/.test(a.name));
const manifest = JSON.parse(await readFile("public/data/v1/manifest.json"));
if (
  main.gzip_bytes > 200000 ||
  engine.gzip_bytes > 750000 ||
  gzipSync(html).length + css.gzip_bytes > 100000
)
  throw Error("Application bundle budget exceeded");
const report = {
  status: "passed",
  application: {
    initial_js: main,
    optional_3d: engine,
    optional_3d_adapter: adapter,
    css,
    html: {
      bytes: html.length,
      gzip_bytes: gzipSync(html, { level: 9 }).length,
    },
    assets,
  },
  data: manifest.budgets,
  software_notices_bytes: (await stat("dist/THIRD_PARTY_NOTICES.txt")).size,
  notes: [
    "Gzip sizes are deterministic local estimates; hosting Content-Encoding is not assumed.",
    "Optional Plotly loads only on explicit 3D activation; other chapter chunks load near their sections.",
    "No deployment has been performed.",
  ],
};
await writeFile(
  "../docs/website_bundle.json",
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify(
    {
      initial_js_gzip: main.gzip_bytes,
      optional_3d_gzip: engine.gzip_bytes,
      css_gzip: css.gzip_bytes,
      html_gzip: report.application.html.gzip_bytes,
      data: manifest.budgets,
    },
    null,
    2,
  ),
);
