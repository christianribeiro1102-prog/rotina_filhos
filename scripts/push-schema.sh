#!/usr/bin/env bash
# Aplica o esquema Drizzle no banco apontado pelo .env (use o .env de PRODUÇÃO para publicar).
set -euo pipefail
cd "$(dirname "$0")/.."
if [ ! -f .env ]; then
  echo "Crie um .env com DATABASE_URL (veja .env.example)." >&2
  exit 1
fi
set -a
# shellcheck disable=SC1091
source .env
set +a
npx drizzle-kit push
echo "Tabelas aplicadas em: ${DATABASE_URL%%@*}@***"
