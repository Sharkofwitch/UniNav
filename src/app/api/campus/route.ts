export async function GET(request: Request) {
  const simulation = new URL(request.url).searchParams.has("demo");
  const headers = { "Cache-Control": "no-cache" };
  if (process.env.VERCEL === "1") {
    const { previewSnapshot } = await import("@/lib/preview");
    return Response.json(previewSnapshot(simulation), { headers });
  }
  const { latest, searchIndex } = await import("@/db/store");
  const row = latest(simulation ? "simulation" : "upb");
  if (!row) return Response.json({ error: "Kein Datenstand" }, { status: 503 });
  for (const l of row.payload.levels) delete l.plan;
  return Response.json(
    {
      revision: row.id,
      data: row.payload,
      index: searchIndex(row.id),
      feedback: process.env.UNINAV_FEEDBACK === "1",
    },
    { headers },
  );
}
