# ---- deps: install semua package ----
FROM node:20-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

# ---- builder: generate Prisma + build Next.js ----
FROM node:20-slim AS builder
WORKDIR /app
# Install openssl agar Prisma bisa detect versi yang benar
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV PRISMA_CLI_BINARY_TARGETS=debian-openssl-3.0.x
RUN npx prisma generate
RUN npm run build

# ---- runner: image production ----
FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# Install openssl di runtime juga
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Salin hasil build
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/prisma ./prisma

# Direktori data SQLite — akan di-mount sebagai volume
RUN mkdir -p /app/data && chown node:node /app/data

COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh && chown node:node docker-entrypoint.sh

USER node
EXPOSE 3000
ENV PORT=3000

ENTRYPOINT ["./docker-entrypoint.sh"]
