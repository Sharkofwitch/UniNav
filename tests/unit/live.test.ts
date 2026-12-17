import { test, expect } from "vitest";
import { random, seal, unseal, invitation } from "../../src/lib/live";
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
