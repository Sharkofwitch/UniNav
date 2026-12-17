import { readFileSync, writeFileSync } from "node:fs";
const campus = JSON.parse(readFileSync("data/upb.json", "utf8"));
const ids = new Set(
  campus.places.filter((p) => p.kind === "building").map((p) => p.id),
);
const out = {};
for (const item of JSON.parse(readFileSync(process.argv[2], "utf8")).elements) {
  const id = `w${item.id}`;
  if (item.type !== "way" || !ids.has(id)) continue;
  const height = Number(item.tags?.height),
    levels = Number(item.tags?.["building:levels"]);
  if (height > 0 && height < 200) out[id] = { height };
  else if (Number.isInteger(levels) && levels > 0 && levels < 60)
    out[id] = { levels };
}
writeFileSync("data/heights.json", JSON.stringify(out, null, 2) + "\n");
