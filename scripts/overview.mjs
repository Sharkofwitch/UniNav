import { readFileSync, writeFileSync } from "node:fs";
const shapes = JSON.parse(readFileSync("public/context.json", "utf8"));
const xy = ([x, y]) =>
  `${Math.round(1000 + (x - 8.771) * 69000)},${Math.round(700 - (y - 51.708) * 111200)}`;
for (const dark of [false, true]) {
  const colors = dark
    ? [
        "#212827",
        "#243e32",
        "#183c53",
        "#36393d",
        "#363f40",
        "#495556",
        "#849595",
      ]
    : ["#f2f1e9", "#cfe6c5", "#acdbea", "#e1e3e3", "#d4d7dc", "#fff", "#fff"];
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1400" viewBox="0 0 2000 1400"><path fill="${colors[0]}" d="M0 0h2000v1400H0Z"/>`,
  ];
  for (const [i, kind] of [
    "green",
    "water",
    "parking",
    "road",
    "foot",
    "building",
  ].entries()) {
    const line = kind === "road" || kind === "foot";
    const color = colors[[1, 2, 3, 5, 6, 4][i]];
    const attrs = line
      ? `stroke="${color}" fill="none" stroke-width="${kind === "road" ? 7 : dark ? 2.4 : 2}" stroke-linejoin="round"`
      : `fill="${color}" stroke="${kind === "building" ? (dark ? "#657078" : "#aab5c2") : color}" stroke-width=".55"`;
    parts.push(`<g ${attrs}>`);
    const paths = shapes
      .filter((s) => s.kind === kind)
      .map((shape) => `M${shape.points.map(xy).join(" ")}`);
    // Independent open subpaths share one stroke. Keep polygon fills independent.
    if (line) parts.push(`<path d="${paths.join("")}"/>`);
    else for (const path of paths) parts.push(`<path d="${path}Z"/>`);
    parts.push("</g>");
  }
  writeFileSync(
    `public/overview-${dark ? "dark" : "light"}.svg`,
    parts.join("") + "</svg>",
  );
}
