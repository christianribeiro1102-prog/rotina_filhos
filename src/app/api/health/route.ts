import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchemaSafe } from "@/lib/migrate";
import { describeError } from "@/lib/server-errors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * "O app está no ar?" — responde sempre 200 com o estado do banco de dados.
 * Para detalhes de configuração use /api/diagnostico.
 */
export async function GET() {
  await ensureSchemaSafe();
  try {
    await db.execute(sql`select 1`);
    return NextResponse.json({ ok: true, database: "connected" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json(
      { ok: true, database: "unavailable", detail: describeError(error, "Banco de dados indisponível.") },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}
