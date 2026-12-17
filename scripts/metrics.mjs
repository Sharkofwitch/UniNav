import { readFileSync, writeFileSync } from "node:fs";
const report = JSON.parse(readFileSync(process.argv[2], "utf8"));
const { categories, audits } = report;
const scores = Object.fromEntries(
  ["performance", "accessibility", "best-practices"].map((k) => [
    k,
    Math.round(categories[k].score * 100),
  ]),
);
const metrics = Object.fromEntries(
  [
    "largest-contentful-paint",
    "cumulative-layout-shift",
    "total-blocking-time",
    "first-contentful-paint",
  ].map((k) => [k, audits[k].numericValue]),
);
const evidence = {
  date: report.fetchTime,
  version: report.lighthouseVersion,
  device: report.configSettings.formFactor,
  throttling: report.configSettings.throttlingMethod,
  scores,
  metrics,
  lcpElement: audits["lcp-breakdown-insight"]?.details?.items?.find(
    (x) => x.type === "node",
  )?.nodeLabel,
};
console.log(evidence);
writeFileSync(
  report.finalDisplayedUrl && new URL(report.finalDisplayedUrl).pathname === "/"
    ? "docs/quality/product.json"
    : "docs/quality/lighthouse.json",
  JSON.stringify(evidence, null, 2) + "\n",
);
if (
  scores.performance < 90 ||
  scores.accessibility < 100 ||
  scores["best-practices"] < 95 ||
  metrics["largest-contentful-paint"] > 2500 ||
  metrics["cumulative-layout-shift"] > 0.05
)
  process.exitCode = 1;
