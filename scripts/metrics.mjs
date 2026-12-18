import { readFileSync, writeFileSync } from "node:fs";
function summarize(report) {
  if (report.runtimeError) throw Error(report.runtimeError.message);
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
  return {
    path: new URL(report.finalDisplayedUrl).pathname,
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
}
const runs = process.argv
  .slice(2)
  .map((path) => summarize(JSON.parse(readFileSync(path, "utf8"))));
if (
  ![1, 3].includes(runs.length) ||
  !["/", "/app"].includes(runs[0].path) ||
  new Set(runs.map((r) => r.date)).size !== runs.length ||
  runs.some(
    (r) =>
      r.path !== runs[0].path ||
      r.device !== "mobile" ||
      r.throttling !== "simulate" ||
      r.version !== runs[0].version ||
      Object.values({ ...r.metrics, ...r.scores }).some(
        (v) => !Number.isFinite(v),
      ),
  )
)
  throw Error("Expected one or three comparable mobile Lighthouse reports");
// Never average away an accessibility failure. For timing variability use
// the median of three independent cold navigations and retain every sample.
const median = (values) =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];
const scores = {
  performance: median(runs.map((r) => r.scores.performance)),
  accessibility: Math.min(...runs.map((r) => r.scores.accessibility)),
  "best-practices": Math.min(...runs.map((r) => r.scores["best-practices"])),
};
const metrics = Object.fromEntries(
  Object.keys(runs[0].metrics).map((k) => [
    k,
    median(runs.map((r) => r.metrics[k])),
  ]),
);
const evidence = runs.length === 1 ? runs[0] : { scores, metrics, runs };
console.log(evidence);
writeFileSync(
  runs[0].path === "/"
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
