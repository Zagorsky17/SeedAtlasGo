import { build } from "esbuild";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const result = await build({
  entryPoints: ["src/ui.js"],
  outfile: "app.js",
  bundle: true,
  format: "iife",
  target: "es2022",
  minify: true,
  metafile: true,
  legalComments: "inline",
});
const licenses = new Map();
for (const input of Object.keys(result.metafile.inputs)) {
  if (!input.startsWith("node_modules/")) continue;
  let dir = dirname(input);
  while (!existsSync(join(dir, "package.json"))) dir = dirname(dir);
  const pkg = JSON.parse(readFileSync(join(dir, "package.json")));
  licenses.set(
    pkg.name + "@" + pkg.version,
    readFileSync(join(dir, "LICENSE"), "utf8"),
  );
}
writeFileSync(
  "LICENSES.txt",
  Array.from(licenses, ([name, license]) => name + "\n" + license).join("\n\n"),
);
const archive = "Seed-Atlas.zip";
const bytes = execFileSync(
  "zip",
  [
    "-X",
    "-q",
    "-",
    "index.html",
    "app.js",
    "style.css",
    "README.md",
    "LICENSES.txt",
  ],
  { maxBuffer: 8 * 1024 * 1024 },
);
writeFileSync(archive, bytes);
writeFileSync(
  archive + ".sha256",
  createHash("sha256").update(bytes).digest("hex") + "  " + archive + "\n",
);
