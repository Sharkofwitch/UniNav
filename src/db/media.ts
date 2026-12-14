import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { sql } from "./store";
import type { Account } from "./admin";
export async function upload(req: Request, user: Account) {
  const q = new URL(req.url).searchParams,
    kind = q.get("kind"),
    campus = q.get("campus");
  const invalid = () =>
    Response.json(
      { error: "Bild ungültig. PNG/JPEG, max. 12 MB, 36 MP, Panorama 2:1." },
      { status: 422 },
    );
  if (
    !["panorama", "plan"].includes(kind ?? "") ||
    !["simulation", "upb"].includes(campus ?? "")
  )
    return invalid();
  const buf = Buffer.from(await req.arrayBuffer());
  if (
    buf.length > 12000000 ||
    !buf
      .subarray(0, req.headers.get("content-type") === "image/png" ? 8 : 3)
      .equals(
        Buffer.from(
          req.headers.get("content-type") === "image/png"
            ? "89504e470d0a1a0a"
            : "ffd8ff",
          "hex",
        ),
      )
  )
    return invalid();
  const key = randomUUID();
  let image, preview;
  try {
    const src = sharp(buf, {
      limitInputPixels: 36000000,
      failOn: "warning",
    }).timeout({ seconds: 10 });
    const meta = await src.metadata();
    if (
      !meta.width ||
      !meta.height ||
      (kind === "panorama" && meta.width !== meta.height * 2)
    )
      return invalid();
    image = await src
      .resize({ width: 4096, withoutEnlargement: true })
      .webp()
      .toBuffer();
    preview = await sharp(image)
      .resize({ width: 768, withoutEnlargement: true })
      .webp()
      .toBuffer();
  } catch {
    return invalid();
  }
  sql
    .prepare(
      "INSERT INTO media(id,kind,image,preview,campus,author) VALUES(?,?,?,?,?,?)",
    )
    .run(key, kind, image, preview, campus, user.login);
  return Response.json(
    { media: key },
    { headers: { "Cache-Control": "no-store" } },
  );
}
