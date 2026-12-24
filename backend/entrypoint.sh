#!/bin/sh
set -e

echo "Applying database migrations..."
python manage.py migrate --noinput

if [ "${SEED_DEMO_DATA:-true}" = "true" ]; then
  echo "Seeding sample data (idempotent)..."
  python manage.py seed_data
fi

echo "Collecting static files..."
python manage.py collectstatic --noinput || true

echo "Starting application server..."
exec "$@"
