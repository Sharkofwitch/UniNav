import { test, expect } from "vitest";
import {
  random,
  seal,
  unseal,
  invitation,
  allArrived,
  fresh,
} from "../../src/lib/live";
import { demo } from "../../scripts/demo";
test("arrival needs fresh evidence for every sender and a consistent meeting point", () => {
  const goal = demo().places.find((p) => p.id === "bus")!;
  const now = Date.now();
  const first = {
    name: "A",
    sender: "1",
    at: now,
    updated: now,
    meeting: goal.id,
    place: goal.id,
  };
  const other = {
    name: "B",
    sender: "2",
    at: now,
    updated: now,
    point: goal.position,
    accuracy: 5,
  };
  expect(allArrived([first, other], 2, goal, now)).toBe(true);
  expect(fresh(first, now + 30000)).toBe(true);
  expect(fresh(first, now + 30001)).toBe(false);
  expect(allArrived([first, other], 3, goal, now)).toBe(false);
  for (const delta of [
    { accuracy: 15 },
    { at: now - 31000 },
    { at: now + 1 },
    { updated: now + 1 },
    { updated: now - 30001 },
    { meeting: "O" },
  ])
    expect(allArrived([first, { ...other, ...delta }], 2, goal, now)).toBe(
      false,
    );
});
test("live packets use unique IVs and bind group and sender", async () => {
  const invite = { group: random(), key: random() },
    sender = random(),
    value = { name: "Test", place: "A", at: Date.now() };
  const packet = await seal(invite, sender, value);
  expect(invitation(`#live=${invite.group}.${invite.key}`)).toEqual(invite);
  expect(packet).not.toEqual(await seal(invite, sender, value));
  const item = { sender, packet, updated: Date.now() };
  expect((await unseal(invite, item)).name).toBe("Test");
  await expect(unseal({ ...invite, key: random() }, item)).rejects.toThrow();
  await expect(unseal({ ...invite, group: random() }, item)).rejects.toThrow();
  await expect(unseal(invite, { ...item, sender: random() })).rejects.toThrow();
  await expect(
    unseal(invite, {
      ...item,
      packet: (packet.startsWith("A") ? "B" : "A") + packet.slice(1),
    }),
  ).rejects.toThrow();
});
