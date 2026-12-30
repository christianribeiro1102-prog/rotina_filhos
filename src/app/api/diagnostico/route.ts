import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { describeError } from "@/lib/server-errors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function safeHost(url: string | undefined): { host: string | null; database: string | null; ssl: boolean } {
  if (!url) return { host: null, database: null, ssl: false };
  try {
    const parsed = new URL(url);
    return { host: parsed.hostname || null, database: parsed.pathname.replace(/^\//, "") || null, ssl: /sslmode=require/i.test(url) };
  } catch {
    return { host: "formato inválido", database: null, ssl: false };
  }
}

function runtimeName(): string {
  const ua = String((globalThis as { navigator?: { userAgent?: string } }).navigator?.userAgent ?? "");
  if (/cloudflare-workers/i.test(ua)) return "cloudflare-workers";
  if (/vercel/i.test(process.env.VERCEL ?? "")) return "vercel";
  return "node";
}

/**
 * Diagnóstico público (sem dados de crianças): mostra se o banco está configurado,
 * se responde e se as tabelas já existem. Serve para saber exatamente o que corrigir.
 */
export async function GET() {
  const started = Date.now();
  const configured = Boolean(process.env.DATABASE_URL);
  const { host, database, ssl } = safeHost(process.env.DATABASE_URL);
  const runtime = runtimeName();
  const result = {
    ok: false,
    runtime,
    database: { configured, host, database, ssl, connected: false, tables: false, error: null as string | null },
    steps: [] as string[],
    ms: 0,
  };

  if (!configured) {
    result.database.error = describeError(new Error("DATABASE_URL não configurada"));
    result.steps.push(
      "Adicione a variável DATABASE_URL nas configurações do projeto (Vercel: Settings → Environment Variables; Cloudflare: Settings → Variables and Secrets) e faça um novo deploy.",
      "O valor é a connection string do seu banco (Neon, Supabase, Railway...), terminando com ?sslmode=require.",
    );
  } else {
    try {
      await db.execute(sql`select 1`);
      result.database.connected = true;
      try {
        await db.execute(sql`select 1 from profiles limit 1`);
        result.database.tables = true;
      } catch {
        result.database.tables = false;
      }
      if (result.database.tables) {
        result.ok = true;
        result.steps.push("Banco conectado e tabelas criadas. Está tudo pronto para criar perfis.");
      } else {
        result.steps.push("Banco conectado. Abra a página inicial do app uma vez para criar as tabelas automaticamente.");
      }
    } catch (error) {
      result.database.error = describeError(error, "Não consegui conectar ao banco de dados.");
      console.error("[diagnostico]", error);
      result.steps.push(result.database.error);
      if (runtime === "cloudflare-workers") {
        result.steps.push(
          "No Cloudflare Workers, conexões TCP diretas ao PostgreSQL podem ser bloqueadas. Opções: usar Cloudflare Hyperdrive ou publicar na Vercel (funciona direto com a mesma DATABASE_URL).",
        );
      }
    }
  }

  result.ms = Date.now() - started;
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
