import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";

// Single-process, memory-only relay. Never include these records in DB backups.
type Sender = {
  digest: string;
  viewer: string;
  packet?: string;
  updated: number;
};
type Group = {
  expires: number;
  senders: Map<string, Sender>;
  viewers: Map<string, number>;
  reads: number;
  joins: number;
  reset: number;
};
const groups = new Map<string, Group>();
let created = 0,
  reset = 0;
const secret = () => randomBytes(32).toString("base64url");
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const id = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const input = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("create"),
    ttl: z.number().int().min(1).max(86400),
  }),
  z.strictObject({ action: z.literal("join"), group: id, viewer: id }),
  z.strictObject({ action: z.literal("read"), group: id, viewer: id }),
  z.strictObject({
    action: z.literal("send"),
    group: id,
    sender: id,
    token: id,
    packet: z
      .string()
      .min(40)
      .max(1024)
      .regex(/^[A-Za-z0-9_-]+$/),
  }),
  z.strictObject({
    action: z.literal("stop"),
    group: id,
    sender: id,
    token: id,
  }),
]);
function reply(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function POST(request: Request) {
  if (process.env.VERCEL === "1") return reply({}, 503);
  if (
    request.headers.get("origin") !==
      (process.env.UNINAV_ORIGIN || "http://localhost:3000") ||
    request.headers.get("x-uninav") !== "1"
  )
    return reply({}, 403);
  const size = Number(request.headers.get("content-length"));
  if (
    !size ||
    size > 2048 ||
    request.headers.get("content-type") !== "application/json"
  )
    return reply({}, 413);
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply({}, 400);
  const v = parsed.data,
    now = Date.now();
  if (v.action === "create") {
    if (now >= reset) {
      created = 0;
      reset = now + 60000;
    }
    if (++created > 60 || groups.size >= 500) return reply({}, 429);
    const group = secret(),
      expires = now + v.ttl * 1000;
    groups.set(group, {
      expires,
      senders: new Map(),
      viewers: new Map(),
      reads: 0,
      joins: 0,
      reset: now + 60000,
    });
    setTimeout(() => groups.delete(group), v.ttl * 1000).unref();
    return reply({ group, expires });
  }
  const g = groups.get(v.group);
  if (!g || now >= g.expires) {
    groups.delete(v.group);
    return reply({}, 410);
  }
  if (now >= g.reset) {
    g.reads = 0;
    g.joins = 0;
    g.reset = now + 60000;
  }
  if (v.action === "read" || v.action === "join") {
    if (v.action === "read" && ++g.reads > 900) return reply({}, 429);
    for (const [key, at] of g.viewers)
      if (now - at > 10000) g.viewers.delete(key);
    const participants = new Set([
      ...g.viewers.keys(),
      ...Array.from(g.senders.values(), (s) => s.viewer),
    ]);
    if (participants.size >= 8 && !participants.has(v.viewer))
      return reply({}, 409);
    g.viewers.set(v.viewer, now);
  }
  if (v.action === "read") {
    return reply({
      expires: g.expires,
      viewers: g.viewers.size,
      senders: g.senders.size,
      items: Array.from(g.senders, ([sender, { packet, updated }]) => ({
        sender,
        packet,
        updated,
      })).filter((s) => s.packet),
    });
  }
  if (v.action === "join") {
    if (++g.joins > 24) return reply({}, 429);
    if (
      g.senders.size >= 8 ||
      Array.from(g.senders.values()).some((s) => s.viewer === v.viewer)
    )
      return reply({}, 409);
    const token = secret(),
      sender = secret();
    g.senders.set(sender, {
      viewer: v.viewer,
      digest: hash(token),
      updated: 0,
    });
    return reply({ sender, token });
  }
  const owner = g.senders.get(v.sender);
  if (!owner || hash(v.token) !== owner.digest) return reply({}, 403);
  if (v.action === "stop") {
    g.senders.delete(v.sender);
    g.viewers.delete(owner.viewer);
    if (!g.senders.size) groups.delete(v.group);
    return reply({ deleted: true });
  }
  if (now - owner.updated < 1000) return reply({}, 429);
  owner.packet = v.packet;
  owner.updated = now;
  return reply({ ok: true });
}
