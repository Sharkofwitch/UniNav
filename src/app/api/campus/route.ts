import { latest } from "@/db/store";
import {searchIndex} from "@/db/store"
export function GET(request: Request) {
  const row = latest(
    new URL(request.url).searchParams.has("demo") ? "simulation" : "upb",
  );
  if (!row) return Response.json({ error: "Kein Datenstand" }, { status: 503 });
  return Response.json(
    { revision: row.id, data: row.payload,index:searchIndex(row.id) },
    { headers: { "Cache-Control": "no-cache" } },
  );
}
