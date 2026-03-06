#!/bin/sh
# Seed default files into Docker volumes (no-clobber).
# Runs once on first deploy; existing files are never overwritten.

# logos.json → /app/data/
cp -n /app/data-defaults/logos.json /app/data/logos.json 2>/dev/null || true

# Logo images → /app/static/uploads/logos/
if [ -d /app/static-defaults/logos ]; then
  cp -rn /app/static-defaults/logos /app/static/uploads/ 2>/dev/null || true
fi

exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2
