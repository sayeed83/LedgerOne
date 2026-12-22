#!/usr/bin/env bash
# Bootstraps a local LedgerOne development environment: installs workspace
# dependencies, provisions a local .env, starts MySQL/Redis/MinIO via Docker
# Compose, and applies Prisma migrations.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

echo "==> Installing API and Web dependencies"
(cd "$ROOT_DIR/api" && npm install)
(cd "$ROOT_DIR/web" && npm install)

if [ ! -f "$ROOT_DIR/api/.env" ] && [ -f "$ROOT_DIR/api/.env.example" ]; then
  echo "==> Creating api/.env from api/.env.example"
  cp "$ROOT_DIR/api/.env.example" "$ROOT_DIR/api/.env"
fi

echo "==> Starting MySQL, Redis, and MinIO (docker/docker-compose.dev.yml)"
docker compose -f docker/docker-compose.dev.yml up -d

echo "==> Waiting for MySQL to become healthy"
until [ "$(docker compose -f docker/docker-compose.dev.yml ps -q mysql | xargs docker inspect -f '{{.State.Health.Status}}')" = "healthy" ]; do
  sleep 2
done

echo "==> Applying database migrations"
bash "$ROOT_DIR/api/scripts/db/migrate.sh"

echo "==> Development environment ready."
echo "    Run 'cd api && npm run dev' and 'cd web && npm run dev' in separate terminals to start the apps."
