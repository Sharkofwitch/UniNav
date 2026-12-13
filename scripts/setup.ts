import { readFileSync } from "node:fs";
import { sql, write } from "../src/db/store";
import { validate } from "../src/lib/model";
import { demo } from "./demo";
import { hash, argon2id } from "argon2";
async function setup() {
  sql.transaction(() => {
    if (sql.pragma("user_version", { simple: true }) === 0)
      sql.exec(readFileSync("src/db/001.sql", "utf8"));
    for (const data of [
      validate(JSON.parse(readFileSync("data/upb.json", "utf8"))),
      demo(),
    ]) {
      const r = sql
        .prepare("INSERT OR IGNORE INTO drafts VALUES (?,0,?)")
        .run(data.id, JSON.stringify(data));
      if (r.changes) write(data, 0, "setup", true);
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
