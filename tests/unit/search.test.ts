import { expect, test } from "vitest";
import { demo } from "../../scripts/demo";
import { find, indexPlaces } from "../../src/lib/search";
const data = demo();
const index = indexPlaces(data.places);
const examples = data.places
  .filter((p) => p.kind === "room")
  .flatMap((p) =>
    [
      p.code,
      p.code.toLowerCase(),
      p.code.replace(".", " "),
      p.code.replace(".", "-"),
      p.code.replace(".", ""),
      p.code.replace(".", ".00"),
      p.code[0] + " " + p.code.slice(1),
      p.code.replace(".", " . "),
    ].map((input) => ({ input, id: p.id })),
  );
test.each(examples)("$input → $id", ({ input, id }) =>
  expect(find(index, input)[0]).toBe(id),
);
test.each(["Gebäude", "Gebaude", "Gebaeude", "Gebäudx", "Geböudx", "building"])(
  "%s",
  (q) => expect(find(index, q)).toContain("O"),
);
test("fuzzy and equipment", () => {
  expect(find(index, "Seminarram")).toContain("O2.267");
  expect(find(index, "wlan")).toHaveLength(8);
  expect(find(index, "O2.268")).toContain("O2.267");
});
test("20k entries", () => {
  const large = indexPlaces(
    Array.from({ length: 20000 }, (_, i) => ({
      ...data.places[0],
      id: `${i}`,
      code: `X${i}`,
    })),
  );
  const start = performance.now();
  expect(find(large, "x19999")[0]).toBe("19999");
  console.log("20k exact ms", performance.now() - start);
});
