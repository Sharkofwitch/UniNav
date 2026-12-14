import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const files = readdirSync(".next/static", { recursive: true })
  .filter((f) => /\.(js|css|woff2)$/.test(f))
  .map((f) => "/_next/static/" + f);
const build = readFileSync(".next/BUILD_ID", "utf8").trim();
writeFileSync(
  "public/sw.js",
  `const version=${JSON.stringify("uninav-" + build)},assets=${JSON.stringify(files)};\n` +
    readFileSync("scripts/offline.js", "utf8"),
);
