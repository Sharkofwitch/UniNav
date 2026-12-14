import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";
import { eq, desc } from "drizzle-orm";
import { type Campus, validate } from "../lib/model";
import { mkdirSync } from "node:fs";
import { indexPlaces, type Index } from "../lib/search";
const revisions = sqliteTable("revisions", {
  id: integer().primaryKey(),
  campus: text().notNull(),
  payload: text({ mode: "json" }).$type<Campus>().notNull(),
  author: text().notNull(),
});
const dir = process.env.UNINAV_DIR || "storage";
mkdirSync(dir, { recursive: true });
export const sql = new Database(`${dir}/campus.sqlite`);
sql.pragma("journal_mode=WAL");
sql.pragma("foreign_keys=ON");
const db = drizzle(sql);
export function saveIndex(revision: number, c: Campus) {
  sql
    .prepare("INSERT INTO search_index VALUES (?,?)")
    .run(revision, JSON.stringify(indexPlaces(c.places)));
}
export function searchIndex(revision: number): Index {
  const row = sql
    .prepare("SELECT terms FROM search_index WHERE revision=?")
    .get(revision) as { terms: string };
  return JSON.parse(row.terms);
}
export function latest(key: string) {
  return db
    .select()
    .from(revisions)
    .where(eq(revisions.campus, key))
    .orderBy(desc(revisions.id))
    .limit(1)
    .get();
}
export function draft(key: string) {
  const row = sql
    .prepare("SELECT version,payload FROM drafts WHERE campus=?")
    .get(key) as { version: number; payload: string };
  return { version: row.version, data: JSON.parse(row.payload) as Campus };
}
export const write = sql.transaction(
  (payload: Campus, version: number, actor: string, publish: boolean) => {
    const key = payload.id;
    const result = sql
      .prepare(
        "UPDATE drafts SET payload=?,version=version+1 WHERE campus=? AND version=?",
      )
      .run(JSON.stringify(payload), key, version);
    if (result.changes !== 1) throw Error("conflict");
    if (publish) {
      const { id } = db
        .insert(revisions)
        .values({ campus: key, payload: validate(payload), author: actor })
        .returning({ id: revisions.id })
        .get();
      saveIndex(id, payload);
    }
    sql
      .prepare("INSERT INTO audit(actor,action) VALUES (?,?)")
      .run(actor, `${publish ? "publish" : "draft"} ${key} v${version + 1}`);
  },
);
