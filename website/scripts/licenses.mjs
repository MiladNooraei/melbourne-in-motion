import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
// Preserve installed distribution notices, including bundled Plotly dependencies.
const sections = [];
async function visit(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === ".bin") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith("@")) {
        await visit(path);
        continue;
      }
      let pkg;
      try {
        pkg = JSON.parse(await readFile(join(path, "package.json"), "utf8"));
      } catch {
        continue;
      }
      const notices = (await readdir(path)).filter((n) =>
        /^(licen[cs]e|copying|notice|copyright)/i.test(n),
      );
      for (const n of notices) {
        try {
          sections.push(
            `${pkg.name}@${pkg.version} — ${n}\n${await readFile(join(path, n), "utf8")}`,
          );
        } catch {
          /* directory is not a notice file */
        }
      }
    }
  }
}
await visit("node_modules");
await writeFile(
  "dist/THIRD_PARTY_NOTICES.txt",
  sections.sort().join("\n\n" + "=".repeat(72) + "\n\n"),
);
