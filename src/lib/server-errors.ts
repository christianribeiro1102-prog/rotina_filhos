import { NextResponse } from "next/server";

type ErrorLike = {
  code?: string;
  hostname?: string;
  port?: number;
  message?: string;
  cause?: { code?: string; hostname?: string; message?: string };
};

/** Remove credenciais e textos gigantes antes de mostrar o erro na tela. */
export function sanitize(text: string): string {
  return text
    .replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, "postgres://***")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

/** Traduz o erro técnico em uma frase que diz o que corrigir. */
export function describeError(error: unknown, fallback = "Algo deu errado. Tente de novo."): string {
  const err = (error ?? {}) as ErrorLike;
  const code = String(err.code ?? err.cause?.code ?? "");
  const host = String(err.hostname ?? err.cause?.hostname ?? "");
  const message = String(err.message ?? error ?? "");
  const raw = `${message} ${String(err.cause?.message ?? "")}`;
  const where = host && host !== "desconhecido" ? ` (host ${host})` : "";

  if (/DATABASE_URL/.test(message)) {
    return "O banco de dados ainda não está configurado neste servidor: falta a variável DATABASE_URL.";
  }
  if (code === "ENOTFOUND" || code === "EAI_AGAIN" || /getaddrinfo/i.test(raw)) {
    return `Não encontrei o endereço do banco de dados${where}. Confira a DATABASE_URL: o host deve ser o do painel do seu banco (ex.: ep-nome-123.us-east-2.aws.neon.tech).`;
  }
  if (code === "ECONNREFUSED") {
    return `O servidor do banco recusou a conexão${where}. Verifique a porta (normalmente 5432) e se o banco está ativo.`;
  }
  if (code === "ETIMEDOUT" || /timeout|timed out/i.test(raw)) {
    return `O banco de dados demorou demais para responder${where}. Tente de novo em instantes.`;
  }
  if (code === "28P01" || /password authentication failed/i.test(raw)) {
    return "Usuário ou senha do banco estão incorretos. Copie a connection string de novo do painel do banco.";
  }
  if (code === "3D000" || /database .* does not exist/i.test(raw)) {
    return "O nome do banco de dados na URL não existe. Copie a connection string de novo (ex.: .../neondb?sslmode=require).";
  }
  if (code === "42P01" || /relation .* does not exist/i.test(raw)) {
    return "As tabelas do banco ainda não foram criadas. Abra a página inicial do app uma vez; elas são criadas automaticamente.";
  }
  if (/ssl|self signed|certificate/i.test(raw)) {
    return "A conexão segura (SSL) com o banco falhou. Acrescente ?sslmode=require no final da DATABASE_URL.";
  }
  if (/net\.connect|cloudflare:sockets|Cannot find module ['"]pg|not implemented.*net|EHOSTUNREACH/i.test(raw)) {
    return "Este servidor (Cloudflare Workers) não conseguiu abrir conexão TCP com o PostgreSQL. Use o Cloudflare Hyperdrive ou publique na Vercel.";
  }
  const detail = sanitize(message || raw || String(error));
  return detail ? `${fallback} Detalhe: ${detail}` : fallback;
}

/** Registra o erro completo no log e devolve a explicação amigável para a tela. */
export function serverFail(context: string, error: unknown, fallback?: string) {
  console.error(`[api ${context}]`, error);
  return NextResponse.json(
    { error: describeError(error, fallback), context },
    { status: 500, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } },
  );
}
