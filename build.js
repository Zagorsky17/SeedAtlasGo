import { build } from "esbuild";
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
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
const files = [
  "index.html", "app.js", "style.css", "assets/seed-atlas.png",
  "README.md", "README.en.md", "LICENSES.txt",
];
const temp = mkdtempSync(join(tmpdir(), "seed-atlas-"));
let bytes;
try {
  const zipPath = join(temp, archive);
  if (process.platform === "darwin") {
    // Package only the custom Finder icon, leaving local file attributes behind.
    const stagedIndex = join(temp, "index.html");
    writeFileSync(stagedIndex, readFileSync("index.html"));
    execFileSync("osascript", ["-l", "JavaScript", "-e", `
      ObjC.import("AppKit");
      function run([imagePath, ...files]) {
        const image = $.NSImage.alloc.initWithContentsOfFile(imagePath);
        for (const file of files) {
          if (!$.NSWorkspace.sharedWorkspace.setIconForFileOptions(image, file, 0))
            throw Error("Could not apply Finder icon");
        }
      }`, resolve("assets/seed-atlas.png"), stagedIndex, resolve("index.html")]);
    execFileSync("ditto", ["-c", "-k", "--sequesterRsrc", stagedIndex, zipPath]);
    execFileSync("zip", ["-X", "-q", zipPath, ...files.slice(1)]);
  } else {
    execFileSync("zip", ["-X", "-q", zipPath, ...files]);
  }
  bytes = readFileSync(zipPath);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
writeFileSync(archive, bytes);
writeFileSync(
  archive + ".sha256",
  createHash("sha256").update(bytes).digest("hex") + "  " + archive + "\n",
);
