import { ensureSchema } from "@/lib/migrate";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
  try {
    await ensureSchema();
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, hasDatabaseUrl });
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    const message = raw.replace(/postgres(?:ql)?:\/\/\S+/gi, "[DATABASE_URL]").slice(0, 240);
    return Response.json({ ok: false, hasDatabaseUrl, error: message }, { status: 500 });
  }
}
