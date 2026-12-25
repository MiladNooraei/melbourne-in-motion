import { spawnSync } from "node:child_process";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
async function inventory(dir = "dist", prefix = "") {
  const entries = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const path = `${dir}/${e.name}`,
      name = prefix + e.name;
    if (e.isDirectory()) entries.push(...(await inventory(path, name + "/")));
    else
      entries.push([
        name,
        createHash("sha256")
          .update(await readFile(path))
          .digest("hex"),
      ]);
  }
  return entries.sort((a, b) => a[0].localeCompare(b[0]));
}
let first;
for (let run = 0; run < 2; run++) {
  const result = spawnSync("npm", ["run", "build"], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
  const current = await inventory();
  if (run === 0) first = current;
  else {
    if (JSON.stringify(first) !== JSON.stringify(current))
      throw Error("Repeated build output differs");
    const treeHash = createHash("sha256")
      .update(JSON.stringify(current))
      .digest("hex");
    await writeFile(
      "../docs/website_build_reproducibility.json",
      JSON.stringify(
        {
          status: "passed",
          consecutive_builds: 2,
          files: current.length,
          tree_sha256: treeHash,
          node: process.version,
          scope:
            "All static dist files, including hashed application chunks, original frontend data and software notices; same locked environment.",
        },
        null,
        2,
      ) + "\n",
    );
    console.log(
      `PASS two byte-identical builds (${current.length} files); tree ${treeHash}`,
    );
  }
}
