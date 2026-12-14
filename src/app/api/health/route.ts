import { sql } from "@/db/store";
export function GET() {
  const ok = !!sql.prepare("SELECT 1 FROM revisions WHERE campus='upb'").get();
  return Response.json({ ok }, { status: ok ? 200 : 503 });
}
