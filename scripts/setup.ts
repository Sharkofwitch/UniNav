import { readFileSync } from "node:fs";
import { sql, write, saveIndex, draft, latest } from "../src/db/store";
import { validate } from "../src/lib/model";
import { demo } from "./demo";
import { hash, argon2id } from "argon2";
import { existsSync } from "node:fs";
if (existsSync(".env") && !process.env.UNINAV_TEST_KEY)
  process.loadEnvFile(".env");
async function setup() {
  sql.transaction(() => {
    if (sql.pragma("user_version", { simple: true }) === 0)
      sql.exec(readFileSync("src/db/001.sql", "utf8"));
    if (sql.pragma("user_version", { simple: true }) === 1) {
      sql.exec(readFileSync("src/db/002.sql", "utf8"));
      for (const row of sql
        .prepare("SELECT id,payload FROM revisions")
        .all() as { id: number; payload: string }[])
        saveIndex(row.id, validate(JSON.parse(row.payload)));
    }
    if (sql.pragma("user_version", { simple: true }) === 2)
      sql.exec(readFileSync("src/db/003.sql", "utf8"));
    if (sql.pragma("user_version", { simple: true }) === 3)
      sql.exec(readFileSync("src/db/004.sql", "utf8"));
    if (sql.pragma("user_version", { simple: true }) === 4)
      sql.exec(readFileSync("src/db/005.sql", "utf8"));
    for (const data of [
      validate(JSON.parse(readFileSync("data/upb.json", "utf8"))),
      demo(),
    ]) {
      const r = sql
        .prepare("INSERT OR IGNORE INTO drafts VALUES (?,0,?)")
        .run(data.id, JSON.stringify(data));
      if (r.changes) write(data, 0, "setup", true);
      else if (data.id === "simulation") {
        const existing = draft(data.id);
        if (
          existing.version <= 2 &&
          !existing.data.panoramas &&
          ["setup", "seed:hall"].includes(latest(data.id)?.author ?? "") &&
          JSON.stringify(existing.data) ===
            JSON.stringify(latest(data.id)?.payload)
        )
          write(data, existing.version, "seed:tour", true);
      }
      console.log(
        data.id,
        data.places.length,
        "Orte",
        data.edges.length,
        "Kanten",
      );
    }
  })();
  for (const role of ["admin", "editor", "viewer"]) {
    const pw = process.env[`UNINAV_${role.toUpperCase()}_PASSWORD`];
    if (!pw) continue;
    if (pw.length < 14) throw Error("Mindestens 14 Zeichen");
    sql
      .prepare("INSERT OR IGNORE INTO users VALUES (?,?,?,?)")
      .run(
        role,
        await hash(pw, { type: argon2id }),
        role,
        role === "editor" ? "O" : "",
      );
  }
}
void setup();
