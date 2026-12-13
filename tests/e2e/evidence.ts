export function evidence(name: string) {
  return `${process.env.UNINAV_CAPTURE === "1" ? "docs/quality" : "test-results/screenshots"}/${name}.png`;
}
