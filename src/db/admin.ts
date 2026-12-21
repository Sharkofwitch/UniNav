import { createHash, randomBytes } from "node:crypto";
import { verify } from "argon2";
import { isDeepStrictEqual } from "node:util";
import { draft, latest, sql, write } from "./store";
import {
  schema,
  graphCheck,
  withinFootprint,
  type Point,
  type Campus,
} from "../lib/model";
import { z } from "zod";

export type Account = {
  login: string;
  role: "admin" | "editor" | "viewer";
  scope: string;
};
const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export function session(token: string) {
  return sql
    .prepare(
      "SELECT users.login,role,scope FROM sessions JOIN users USING(login) WHERE token=? AND expires>?",
    )
    .get(hash(token), Date.now()) as Account | undefined;
}
export function logout(token: string) {
  sql.prepare("DELETE FROM sessions WHERE token=?").run(hash(token));
}
// Match the cost of checking a configured account. This digest can never authorize a session.
const dummyDigest =
  "$argon2id$v=19$m=65536,t=3,p=4$TmQUM1qHH/+gKz0ZYNRy5Q$W/YOuNCgegQX25/jHJ+sNYFfF63y8WMNAkSJpdg6roM";
export async function login(name: string, password: string) {
  const bucket = Math.floor(Date.now() / 60000);
  const user = sql.prepare("SELECT hash FROM users WHERE login=?").get(name) as
    { hash: string } | undefined;
  const account = user ? hash(name) : "unknown";
  sql.prepare("DELETE FROM attempts WHERE bucket<?").run(bucket);
  sql.prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
  const row = sql
    .prepare(
      "INSERT INTO attempts VALUES (?,?,1) ON CONFLICT(bucket,account) DO UPDATE SET count=count+1 WHERE count<15 RETURNING count",
    )
    .get(bucket, account);
  if (!row) return 429;
  if (!(await verify(user?.hash ?? dummyDigest, password)) || !user) return 401;
  sql
    .prepare("UPDATE attempts SET count=count-1 WHERE bucket=? AND account=?")
    .run(bucket, account);
  const token = randomBytes(32).toString("hex");
  sql
    .prepare("INSERT INTO sessions VALUES (?,?,?)")
    .run(hash(token), name, Date.now() + 28800000);
  return token;
}
const command = z.strictObject({
  action: z.enum(["read", "draft", "publish", "rollback"]),
  campus: z.enum(["upb", "simulation"]),
  version: z.int().optional(),
  data: z.unknown().optional(),
  revision: z.int().optional(),
});
export function editorAllowed(before: Campus, after: Campus, scope: string) {
  if (
    !scope ||
    before.id !== "simulation" ||
    after.places.length < before.places.length ||
    after.levels.length !== before.levels.length
  )
    return false;
  const floors = new Set(
    before.levels.filter((l) => l.building === scope).map((l) => l.id),
  );
  if (!floors.size) return false;
  const ring = before.places.find(
    (p) => p.kind === "building" && p.id === scope,
  )?.ring;
  if (!ring) return false;
  const inside = (point: Point) => withinFootprint(ring, point);
  for (const level of after.levels) {
    if (!floors.has(level.id) || !level.plan) continue;
    const [[u, a], [v, b], [w, c]] = level.plan.controls;
    if (
      !isDeepStrictEqual(
        [u, v, w],
        [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
      ) ||
      ![a, b, c].every(inside) ||
      !inside([b[0] + c[0] - a[0], b[1] + c[1] - a[1]])
    )
      return false;
  }
  const expected = structuredClone(before);
  expected.levels.forEach((l, i) => {
    if (floors.has(l.id) && after.levels[i].plan) l.plan = after.levels[i].plan;
  });
  // Only append indoor graph records. Existing connections (including shared
  // entrances), floor ownership and administrative closures are immutable.
  const ids = new Set([
    before.id,
    ...[
      before.places,
      before.nodes,
      before.edges,
      before.levels,
      before.panoramas ?? [],
    ].flatMap((rows) => rows.map((r) => r.id)),
  ]);
  function fresh(row: {
    id: string;
    provenance: string;
    verified: boolean;
    originalProvenance?: string;
  }) {
    if (
      ids.has(row.id) ||
      row.provenance !== "demo" ||
      row.verified ||
      row.originalProvenance
    )
      return false;
    ids.add(row.id);
    return true;
  }
  for (const n of after.nodes.slice(before.nodes.length)) {
    if (
      !fresh(n) ||
      !inside(n.position) ||
      !n.level ||
      !floors.has(n.level) ||
      ["entrance", "path"].includes(n.kind)
    )
      return false;
    expected.nodes.push(n);
  }
  const local = new Map(
    expected.nodes
      .filter((n) => n.level && floors.has(n.level))
      .map((n) => [n.id, n]),
  );
  for (const e of after.edges.slice(before.edges.length)) {
    if (
      !fresh(e) ||
      !local.has(e.from) ||
      !local.has(e.to) ||
      !inside(local.get(e.from)!.position) ||
      !inside(local.get(e.to)!.position) ||
      e.closedUntil ||
      e.kind === "path"
    )
      return false;
    expected.edges.push(e);
  }
  for (const p of after.places.slice(before.places.length)) {
    if (
      !fresh(p) ||
      p.kind !== "room" ||
      p.building !== scope ||
      !p.level ||
      !floors.has(p.level) ||
      !p.ring
    )
      return false;
    expected.places.push(p);
  }
  for (const p of after.places) {
    if (
      p.building === scope &&
      p.kind === "room" &&
      (!inside(p.position) || !p.ring?.every(inside))
    )
      return false;
    if (p.building === scope && p.kind === "room" && p.node) {
      const door = local.get(p.node);
      if (door?.kind !== "door" || door.level !== p.level) return false;
    }
  }
  expected.places.forEach((p, i) => {
    if (p.kind !== "room" || p.building !== scope) return;
    const next = after.places[i];
    p.name = next.name;
    p.en = next.en;
    if (next.node) p.node = next.node;
    if (next.ring) p.ring = next.ring;
    if (next.capacity !== undefined) p.capacity = next.capacity;
    else delete p.capacity;
  });
  return isDeepStrictEqual(expected, after);
}
export function execute(user: Account, input: unknown) {
  const cmd = command.safeParse(input);
  if (!cmd.success) return { error: "Ungültige Anfrage", status: 400 };
  const { action, campus, version, revision } = cmd.data;
  if (action !== "read") {
    if (
      user.role !== "admin" &&
      !(user.role === "editor" && campus === "simulation" && action === "draft")
    )
      return { error: "Keine Berechtigung", status: 403 };
    const before = draft(campus);
    if (version !== before.version)
      return {
        error: "Zwischenzeitlich geändert. Bitte neu laden.",
        status: 409,
      };
    let raw = cmd.data.data;
    if (action === "rollback") {
      const row = sql
        .prepare("SELECT payload FROM revisions WHERE id=? AND campus=?")
        .get(revision ?? -1, campus) as { payload: string } | undefined;
      if (!row) return { error: "Revision fehlt", status: 404 };
      raw = JSON.parse(row.payload);
    }
    const parsed = schema.safeParse(raw);
    if (!parsed.success)
      return {
        error: parsed.error.issues
          .slice(0, 5)
          .map((e) => `${e.path.join(".")}: ${e.message}`)
          .join("; "),
        status: 422,
      };
    const data = parsed.data;
    if (
      data.id !== campus ||
      data.provenance !== before.data.provenance ||
      (user.role === "editor" && !editorAllowed(before.data, data, user.scope))
    )
      return { error: "Änderung außerhalb der Freigabe", status: 403 };
    const errors = graphCheck(data);
    if (user.role === "editor") {
      const own = sql.prepare(
        "SELECT 1 FROM media WHERE id=? AND author=? AND kind='plan' AND campus='simulation'",
      );
      for (const [i, l] of data.levels.entries()) {
        if (
          l.plan &&
          l.plan.media !== before.data.levels[i]?.plan?.media &&
          !own.get(l.plan.media, user.login)
        )
          return { error: "Grundriss außerhalb der Freigabe", status: 403 };
      }
    }
    if (action !== "draft" && errors.length)
      return {
        error: errors.slice(0, 5).join("; "),
        issues: errors,
        status: 422,
      };
    const media = sql.prepare(
      "SELECT 1 FROM media WHERE id=? AND campus=? AND kind=?",
    );
    for (const p of data.panoramas ?? [])
      if (p.media !== "demo" && !media.get(p.media, campus, "panorama"))
        return { error: "Panorama fehlt", status: 422 };
    for (const l of data.levels)
      if (l.plan && !media.get(l.plan.media, campus, "plan"))
        return { error: "Grundriss fehlt", status: 422 };
    // Historical records already carry the provenance of the published revision.
    if (action !== "rollback") {
      const now = new Date().toISOString();
      for (const field of [
        "places",
        "levels",
        "edges",
        "nodes",
        "panoramas",
      ] as const) {
        const previous = new Map(
          (before.data[field] ?? []).map((x) => [x.id, x]),
        );
        for (const item of data[field] ?? []) {
          const old = previous.get(item.id);
          if (!isDeepStrictEqual(old, item)) {
            item.updatedAt = now;
            if (campus === "upb" && item.provenance === "osm")
              item.provenance = "manual";
            const source = old?.originalProvenance ?? old?.provenance;
            if (source && source !== item.provenance)
              item.originalProvenance = source;
            else delete item.originalProvenance;
            if (user.role === "editor" || (old?.verified && item.verified))
              item.verified = false;
          }
        }
      }
      data.updatedAt = now;
    }
    try {
      sql.transaction(() => {
        write(data, version, user.login, action !== "draft");
        if (action === "rollback")
          sql
            .prepare("INSERT INTO audit(actor,action) VALUES (?,?)")
            .run(user.login, `rollback ${campus} → ${revision}`);
      })();
    } catch (e) {
      if (e instanceof Error && e.message === "conflict")
        return { error: "Versionskonflikt", status: 409 };
      throw e;
    }
  }
  return {
    user,
    ...draft(campus),
    published: latest(campus)?.payload,
    feedback:
      user.role === "admin" && process.env.UNINAV_FEEDBACK === "1"
        ? sql
            .prepare(
              "SELECT category,count FROM feedback WHERE campus=? ORDER BY count DESC,category",
            )
            .all(campus)
        : undefined,
    history: sql
      .prepare(
        "SELECT id,author,created FROM revisions WHERE campus=? ORDER BY id DESC LIMIT 50",
      )
      .all(campus),
    audit:
      user.role === "admin"
        ? sql.prepare("SELECT * FROM audit ORDER BY id DESC LIMIT 50").all()
        : [],
  };
}
