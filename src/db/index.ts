import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// Conexão preguiçosa: o build da Vercel nunca abre conexão com o banco.
// Se DATABASE_URL faltar ou estiver errada, o erro aparece só na primeira
// requisição real, com mensagem clara no log.
const globalForDb = globalThis as typeof globalThis & {
  __rotinaPool?: Pool;
};

let pool: Pool | null = null;

// No Cloudflare Workers uma conexão não pode ser usada por duas requisições,
// nem para esperar na fila: por isso há um pool por requisição.
const onWorkers = /cloudflare-workers/i.test(String((globalThis as { navigator?: { userAgent?: string } }).navigator?.userAgent ?? ""));
const requestPools = new WeakMap<object, Pool>();

function workersPool(connectionString: string): Pool {
  // Contexto da requisição atual, criado pelo adaptador da Cloudflare (OpenNext).
  const context = (globalThis as unknown as Record<symbol, { ctx?: object } | undefined>)[Symbol.for("__cloudflare-context__")];
  const key = context?.ctx;
  const existing = key ? requestPools.get(key) : undefined;
  if (existing) return existing;
  const created = new Pool({ connectionString, max: 3, maxUses: 1, idleTimeoutMillis: 1 });
  if (key) requestPools.set(key, created);
  return created;
}

function getPool(): Pool {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL não configurada. Adicione DATABASE_URL nas variáveis de ambiente/Secrets da hospedagem (Cloudflare Workers → Settings → Variables and Secrets, ou Vercel → Settings → Environment Variables).",
    );
  }
  if (onWorkers) return workersPool(databaseUrl);
  if (pool) return pool;
  if (globalForDb.__rotinaPool) {
    pool = globalForDb.__rotinaPool;
    return pool;
  }
  pool = new Pool({ connectionString: databaseUrl, max: 3, idleTimeoutMillis: 10_000 });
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
