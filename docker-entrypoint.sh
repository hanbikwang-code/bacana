#!/bin/sh
set -e

echo "==> Menjalankan migrasi database..."
npx prisma db push --skip-generate

echo "==> Memulai aplikasi Bacana..."
exec npm start
