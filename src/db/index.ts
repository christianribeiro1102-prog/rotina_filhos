import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// Conexão preguiçosa: o build da Vercel nunca abre conexão com o banco.
// Se DATABASE_URL faltar ou estiver errada, o erro aparece só na primeira
// requisição real, com mensagem clara no log.
const globalForDb = globalThis as typeof globalThis & {
  __rotinaPool?: Pool;
};

let pool: Pool | null = null;

function getPool(): Pool {
  if (pool) return pool;
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL não configurada. Na Vercel: Project → Settings → Environment Variables → adicione DATABASE_URL.",
    );
  }
  if (globalForDb.__rotinaPool) {
    pool = globalForDb.__rotinaPool;
    return pool;
  }
  // No Cloudflare Workers cada requisição tem seu próprio socket: reaproveitar a
  // conexão entre requisições trava. Fora do Workers (Vercel, Node) o pool normal é mais rápido.
  const onWorkers = /cloudflare-workers/i.test(String((globalThis as { navigator?: { userAgent?: string } }).navigator?.userAgent ?? ""));
  pool = new Pool(onWorkers
    ? { connectionString: databaseUrl, max: 3, maxUses: 1, idleTimeoutMillis: 1 }
    : { connectionString: databaseUrl, max: 3, idleTimeoutMillis: 10_000 });
  if (process.env.NODE_ENV !== "production") {
    globalForDb.__rotinaPool = pool;
  }
  return pool;
}

// Proxy mantém a API `db.select()...` intacta e só cria o pool no primeiro uso.
export const db = new Proxy({} as ReturnType<typeof drizzle>, {
  get(_target, property, receiver) {
    const real = drizzle(getPool());
    const value = Reflect.get(real, property, receiver);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { getPool as pool };
