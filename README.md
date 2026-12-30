# Rotina Divertida 📱✨

App de rotina gamificado para crianças de 8 a 12 anos, feito com **Next.js 16 (App Router) + PostgreSQL (Drizzle ORM) + PWA**.

Cada criança tem um **perfil próprio com link de ativação pessoal** (`/ativar#chave`), personagens que evoluem durante a semana, tarefas diárias, metas semanais, conquistas e uma lojinha de estrelas. Todo o progresso fica salvo no banco e também em uma cópia local do aparelho (funciona mesmo fechando o app ou sem internet no momento).

---

## 🟢 Publicar SEM usar nenhum comando (só navegador)

Perfeito para quem não usa terminal. Tudo é feito arrastando arquivos e clicando em botões:

### 1) Baixe os arquivos do projeto
No ambiente onde o app foi criado, baixe a pasta do projeto como ZIP (botão de baixar/exportar do painel de arquivos). **Delete dentro dele as pastas `node_modules` e `.next`, e o arquivo `.env`** (senhas não devem ir junto — só o `.env.example` permanece).

### 2) Crie a conta no GitHub e o repositório (só cliques)
1. Acesse [github.com](https://github.com) → **Sign up** (crie a conta grátis com e-mail).
2. Depois de logado, clique no **+** no canto superior direito → **New repository**.
3. Nome: `rotina-divertida` → marque **Private** → **Create repository**.
4. Na página do repositório, clique em **Add file → Upload files**.
5. **Arraste a pasta do projeto** (a que você baixou) para a área de upload — o GitHub sobe tudo.
6. Embaixo, escreva "app inicial" e clique em **Commit changes**.

Pronto: o código está no GitHub sem digitar nenhum comando.

### 3) Banco de dados grátis (só cliques)
1. Acesse [neon.tech](https://neon.tech) → **Sign up** (pode entrar com a conta do GitHub).
2. Clique em **Create project** → dê um nome (ex.: `rotina`) → **Create**.
3. Na página do projeto, vá em **Dashboard** → procure **Connection details** → copie a string que começa com `postgresql://` e **adicione `?sslmode=require` no final**.
4. Guarde essa string — ela é a `DATABASE_URL`.

### 4) Publique na Vercel (só cliques)
1. Acesse [vercel.com](https://vercel.com) → **Sign up** → escolha **Continue with GitHub**.
2. No Dashboard, clique em **Add New… → Project**.
3. Em **Import Git Repository**, encontre `rotina-divertida` e clique em **Import**.
   - Se não aparecer: clique em **Adjust GitHub App Permissions** e autorize o acesso ao repositório.
4. Na configuração: **Project Name** = `rotina-divertida`, framework detecta **Next.js** sozinho. Não mude mais nada.
5. Abra **Environment Variables** e adicione:
   - `DATABASE_URL` → cole a string do Neon (com `?sslmode=require`)
   - `NEXT_PUBLIC_APP_URL` → deixe em branco por enquanto (preenche depois com a URL final) ou coloque `https://rotina-divertida.vercel.app`
6. Clique em **Deploy**. Aguarde ~1 minuto até aparecer **Congratulations**.
7. **Abra a URL pública** (ex.: `https://rotina-divertida-xxxx.vercel.app`) uma vez — o app cria as tabelas sozinho. Se quiser, depois volte em *Settings → Environment Variables* e ajuste `NEXT_PUBLIC_APP_URL` para a URL exata → **Redeploy**.

### 5) Gere o link de cada criança
Abra o app publicado → **Criar perfil** → apelido + personagem → **Gerar link de ativação** → envie o link ou o QR Code pelo WhatsApp para o celular da criança.

```
https://SEU-APP.vercel.app/ativar#<chave-da-criança>
```

### 6) Instale no celular
- **Android (Chrome):** abrir o link → ⋮ → **Adicionar à tela inicial**
- **iPhone (Safari):** abrir o link → **Compartilhar** → **Adicionar à Tela de Início**


## 🧩 Modo local (funciona mesmo sem banco de dados)

Se o servidor não tiver a variável `DATABASE_URL` configurada, o app **não quebra**: ele detecta isso em `/api/diagnostico` e passa a salvar tudo **no próprio aparelho** (armazenamento local do navegador) — criar perfis, marcar tarefas, rotinas, XP, evolução do personagem e loja.

- Aparece o aviso “Modo neste aparelho” na tela e no painel do link de ativação.
- Os dados ficam naquele celular/navegador (não sincronizam entre aparelhos enquanto não houver banco).
- Assim que a `DATABASE_URL` for configurada e o app reaberto, os perfis locais são **enviados automaticamente para a nuvem** (`POST /api/import`), preservando rotinas, pontos, histórico e itens comprados.
- Para ver o estado do servidor: abra `/api/diagnostico` (mostra banco configurado? conectado? tabelas criadas? e o que fazer).

---

## 🚀 Como publicar (passo a passo com comandos)

### 1) Crie o banco de dados gratuito
Escolha uma opção e copie a string de conexão:

- **Neon** (recomendado): https://neon.tech → crie um projeto → copie a connection string (use a versão com `?sslmode=require`).
- **Supabase**: https://supabase.com → Project Settings → Database → Connection string (URI).
- **Railway** ou **Render**: adicione um serviço PostgreSQL e copie a URL interna/pública.

### 2) Envie o app para o GitHub
```bash
git init
git add -A
git commit -m "Rotina Divertida"
git remote add origin https://github.com/SEU-USUARIO/rotina-divertida.git
git push -u origin main
```

### 3) Publique na Vercel (grátis)
1. Acesse https://vercel.com e entre com a conta do GitHub.
2. **Add New → Project** → importe o repositório `rotina-divertida`.
3. Em **Environment Variables**, adicione:
   - `DATABASE_URL` = a connection string do passo 1
   - `NEXT_PUBLIC_APP_URL` = `https://rotina-divertida.vercel.app` (ou seu domínio depois)
4. Clique em **Deploy**. O esquema do banco é criado automaticamente na primeira visita (não precisa rodar `drizzle-kit push`; se quiser, rode `npx drizzle-kit push` com o `.env` de produção).

> Alternativa: **Railway** ou **Render** — suba o repositório, defina as mesmas variáveis `DATABASE_URL` e `NEXT_PUBLIC_APP_URL`, e use o comando de build `npm run build` + start `npm start`.

### 4) Aplique o esquema no banco de produção
No seu computador, com as variáveis de produção no `.env`:

```bash
npm install
npx drizzle-kit push
```

Isso cria as tabelas `profiles`, `routines`, `routine_logs` e `profile_items`.

### 5) Gere os links de cada criança
1. Abra o app publicado: `https://SEU-APP.vercel.app`
2. Toque em **Criar perfil**, escolha o apelido e o personagem → toque em **Gerar link de ativação**.
3. A tela mostra **QR Code + link + copiar + WhatsApp**. Envie o link para o celular da criança.
4. Repita para cada criança (cada uma ganha uma chave única e privada).

**Formato do link de cada perfil:**
```
https://SEU-APP.vercel.app/ativar#<chave-de-64-caracteres>
```

> ⚠️ Guarde esses links com a família: quem tem o link acessa aquele perfil. Não compartilhe publicamente.

### 6) Instale no celular da criança
- **Android (Chrome):** abra o link → menu ⋮ → **Adicionar à tela inicial / Instalar aplicativo**.
- **iPhone (Safari):** abra o link → botão **Compartilhar** → **Adicionar à Tela de Início**.

Depois disso, o ícone abre o app em tela cheia, e a rotina continua salva mesmo fechando.

---

## 🧪 Desenvolvimento local

```bash
cp .env.example .env   # ajuste a DATABASE_URL local
npm install
npx drizzle-kit push   # cria as tabelas
npm run dev
```

Abra http://localhost:3000

## ✅ Validação

```bash
npx next typegen
npm exec tsc -- --noEmit
npm run build
npm run lint
```

## 🗂️ Estrutura

- `src/app` — páginas (`/`, `/ativar`) e rotas de API (`/api/profiles`, `/api/routines`, `/api/checkins`, `/api/shop`, `/api/device`, `/api/state`, `/api/health`)
- `src/db/schema.ts` — tabelas Drizzle (perfis com chave de ativação, rotinas, registros de progresso, itens)
- `src/lib` — regras do jogo, datas, acesso por chave, cache local do aparelho
- `src/components` — telas (Hoje, Semana, Herói, Rotinas, Loja), personagens e QR Code
- `public/sw.js` + `src/app/manifest.ts` — PWA instalável (ícone na tela inicial)

## 🔒 Privacidade

- As chaves de ativação viajam no fragmento `#` da URL e em cabeçalho próprio — não aparecem em logs de servidor nem em prévias de links.
- Cada operação valida a chave do próprio perfil: um celular não lê nem altera dados de outro perfil.
- Área do responsável protegida por PIN (padrão `1234`, altere em `src/components/screens/RoutinesScreen.tsx`).
- Para produção real, mantenha `DATABASE_URL` apenas no ambiente da hospedagem (nunca no código).
