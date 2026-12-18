export async function GET() {
  if (process.env.VERCEL === "1") {
    const { previewSnapshot } = await import("@/lib/preview");
    const ok = [false, true].every(
      (simulation) => previewSnapshot(simulation).index.length > 0,
    );
    return Response.json({ ok, preview: true }, { status: ok ? 200 : 503 });
  }
  const { sql } = await import("@/db/store");
  const ok = !!sql.prepare("SELECT 1 FROM revisions WHERE campus='upb'").get();
  return Response.json({ ok }, { status: ok ? 200 : 503 });
}
