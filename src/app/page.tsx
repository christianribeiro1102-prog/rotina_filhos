import RotinaApp from "@/components/RotinaApp";
import { ensureSchemaSafe } from "@/lib/migrate";

// A página é sempre dinâmica: o build NUNCA acessa o banco de dados.
// Assim a publicação não quebra mesmo se a DATABASE_URL estiver errada —
// o erro aparece só em tempo de execução, com mensagem clara.
export const dynamic = "force-dynamic";

// A página instalável é pública e estática. Nenhum perfil ou apelido vai no HTML.
export default async function HomePage() {
  // Cria as tabelas automaticamente na primeira visita (não precisa de comandos).
  // ensureSchemaSafe nunca lança: se o banco ainda não estiver configurado, a tela
  // de boas-vindas abre normalmente e o diagnóstico aparece ao tentar criar o perfil.
  await ensureSchemaSafe();
  return <RotinaApp />;
}
