import RotinaApp from "@/components/RotinaApp";
import { ensureSchema } from "@/lib/migrate";

// A página é sempre dinâmica: o build NUNCA acessa o banco de dados.
// Assim a publicação não quebra mesmo se a DATABASE_URL estiver errada —
// o erro aparece só em tempo de execução, com mensagem clara.
export const dynamic = "force-dynamic";

// A página instalável é pública e estática. Nenhum perfil ou apelido vai no HTML.
export default async function HomePage() {
  // Cria as tabelas automaticamente na primeira visita (não precisa de comandos).
  // Se falhar (ex.: banco ainda não configurado), registramos e seguimos —
  // as rotas de API repetem a criação e devolverão o erro detalhado.
  await ensureSchema().catch((error: unknown) => {
    console.error("[migrate] ainda não foi possível criar o esquema:", error);
  });
  return <RotinaApp />;
}
