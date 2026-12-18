import { z } from "zod";
import { categories } from "@/lib/feedback";

const input = z.strictObject({
  campus: z.enum(["simulation", "upb"]),
  category: z.enum(categories),
});
let reset = 0;
let received = 0;
const reply = (status: number) =>
  new Response(null, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request) {
  if (process.env.VERCEL === "1" || process.env.UNINAV_FEEDBACK !== "1")
    return reply(404);
  if (
    request.headers.get("origin") !==
      (process.env.UNINAV_ORIGIN || "http://localhost:3000") ||
    request.headers.get("x-uninav") !== "1"
  )
    return reply(403);
  const size = Number(request.headers.get("content-length"));
  if (
    !Number.isInteger(size) ||
    size <= 0 ||
    size > 128 ||
    request.headers.get("content-type") !== "application/json"
  )
    return reply(413);
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply(400);
  const now = Date.now();
  if (now >= reset) {
    reset = now + 60000;
    received = 0;
  }
  if (++received > 60) return reply(429);
  const { campus, category } = parsed.data;
  const { sql } = await import("@/db/store");
  sql
    .prepare(
      "INSERT INTO feedback(campus,category,count) VALUES (?,?,1) ON CONFLICT(campus,category) DO UPDATE SET count=count+1",
    )
    .run(campus, category);
  return reply(204);
}
