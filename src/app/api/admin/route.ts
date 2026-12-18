import { cookies } from "next/headers";
import { execute, login, logout, session } from "@/db/admin";
import { upload } from "@/db/media";
import { z } from "zod";

const respond = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(request: Request) {
  const origin = process.env.UNINAV_ORIGIN || "http://localhost:3000";
  if (
    request.headers.get("origin") !== origin ||
    request.headers.get("x-uninav") !== "1"
  )
    return respond({ error: "Origin" }, 403);
  const jar = await cookies(),
    token = jar.get("uninav")?.value ?? "";
  const type = request.headers.get("content-type") ?? "";
  const image = type === "image/png" || type === "image/jpeg";
  const max = 12000000;
  const size = Number(request.headers.get("content-length"));
  if (!size || size > max) return respond({ error: "Größenlimit" }, 413);
  const user = session(token);
  if (image) {
    const q = new URL(request.url).searchParams;
    const scoped =
      user?.role === "editor" &&
      user.scope &&
      q.get("scope") === user.scope &&
      q.get("campus") === "simulation" &&
      q.get("kind") === "plan";
    if (!user || (user.role !== "admin" && !scoped))
      return respond({ error: "Keine Berechtigung" }, user ? 403 : 401);
    return upload(request, user);
  }
  if (type !== "application/json")
    return respond({ error: "JSON erwartet" }, 415);
  if (!user && size > 2048)
    return respond({ error: "Anmeldung erforderlich" }, 401);
  const input = await request.json().catch(() => null);
  if (input?.action === "login") {
    const result = z
      .object({
        name: z.string().min(1).max(64),
        password: z.string().max(512),
      })
      .safeParse(input);
    if (!result.success) return respond({ error: "Eingaben prüfen" }, 400);
    const key = await login(result.data.name, result.data.password);
    if (typeof key === "number")
      return respond(
        {
          error:
            key === 429
              ? "Zu viele Versuche. Eine Minute warten."
              : "Anmeldung fehlgeschlagen",
        },
        key,
      );
    logout(token);
    jar.set("uninav", key, {
      httpOnly: true,
      sameSite: "strict",
      secure: origin.startsWith("https:"),
      path: "/api",
      maxAge: 28800,
    });
    return respond({ ok: true });
  }
  if (!user) return respond({ error: "Anmeldung erforderlich" }, 401);
  if (input?.action === "logout") {
    logout(token);
    jar.set("uninav", "", { path: "/api", maxAge: 0 });
    return respond({ ok: true });
  }
  const result = execute(user, input);
  return respond(result, "status" in result ? result.status : 200);
}
