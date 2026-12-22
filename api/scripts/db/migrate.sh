#!/usr/bin/env bash
# Composes the per-module Prisma schema files and applies migrations against
# the database in DATABASE_URL (06_DATABASE_STANDARDS.md). Uses `migrate dev`
# locally so new migrations are generated from schema changes; CI/production
# should call `prisma migrate deploy` directly against the composed schema.
set -euo pipefail

API_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SCHEMA="$API_DIR/src/database/schema.prisma"

npx tsx "$API_DIR/scripts/db/compose-schema.ts"

set -a
# shellcheck disable=SC1091
source "$API_DIR/.env"
set +a

cd "$API_DIR"
npx prisma migrate dev --schema "$SCHEMA" "$@"
