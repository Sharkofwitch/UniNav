import { expect, test } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { hash } from "argon2";

test("login budget is isolated by account and successful checks release their slot", async () => {
  const dir = mkdtempSync(join(tmpdir(), "uninav-login-"));
  const previous = process.env.UNINAV_DIR;
  process.env.UNINAV_DIR = dir;
  const { sql } = await import("../../src/db/store");
  try {
    for (const migration of ["001", "002", "003", "004"])
      sql.exec(readFileSync(`src/db/${migration}.sql`, "utf8"));
    const { login } = await import("../../src/db/admin");
    const digest = await hash("test-fixture-only");
    for (const name of ["one", "two"])
      sql
        .prepare("INSERT INTO users VALUES (?,?,'viewer','')")
        .run(name, digest);
    const now = Math.floor(Date.now() / 60000);
    for (const bucket of [now, now + 1])
      sql
        .prepare("INSERT INTO attempts VALUES (?,?,15)")
        .run(bucket, createHash("sha256").update("one").digest("hex"));
    expect(await login("one", "test-fixture-only")).toBe(429);
    expect(await login("two", "test-fixture-only")).toBeTypeOf("string");
    expect(
      sql
        .prepare("SELECT count FROM attempts WHERE account=?")
        .get(createHash("sha256").update("two").digest("hex")),
    ).toEqual({ count: 0 });
    expect(await login("missing", "test-fixture-only")).toBe(401);
  } finally {
    sql.close();
    if (previous === undefined) delete process.env.UNINAV_DIR;
    else process.env.UNINAV_DIR = previous;
    rmSync(dir, { recursive: true, force: true });
  }
});
