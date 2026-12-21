import { cookies } from "next/headers";
import { session } from "@/db/admin";
import { sql, latest } from "@/db/store";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const media = sql
    .prepare("SELECT kind,campus,author FROM media WHERE id=?")
    .get(id) as { kind: string; campus: string; author: string } | undefined;
  const user = session((await cookies()).get("uninav")?.value ?? "");
  const admin =
    user?.role === "admin" ||
    (user?.role === "editor" &&
      media?.author === user.login &&
      media.campus === "simulation" &&
      media.kind === "plan");
  if (
    !media ||
    (!admin &&
      !(
        media.kind === "panorama" &&
        latest(media.campus)?.payload.panoramas?.some((p) => p.media === id)
      ))
  )
    return new Response(null, { status: 404 });
  const column = new URL(req.url).searchParams.has("preview")
    ? "preview"
    : "image";
  const blob = sql
    .prepare(`SELECT ${column} FROM media WHERE id=?`)
    .pluck()
    .get(id) as Buffer;
  return new Response(new Uint8Array(blob), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
