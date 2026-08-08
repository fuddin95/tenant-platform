FROM node:26-alpine AS base
WORKDIR /app

# Install dependencies (cache layer)
FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/web/package.json ./apps/web/
COPY packages/types/package.json ./packages/types/
COPY packages/database/package.json ./packages/database/
RUN npm ci

# Generate Prisma client
FROM deps AS builder
COPY . .

# NEXT_PUBLIC_* vars are inlined into the client bundle at BUILD time — they are
# not read from the environment at runtime. Without these ARGs the browser
# bundle bakes in `undefined` while the server process still sees the runtime
# var, so SSR renders correctly and hydration then throws. Railway exposes
# service variables to Dockerfile builds as build args.
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_OAUTH_ENABLED
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_OAUTH_ENABLED=$NEXT_PUBLIC_OAUTH_ENABLED

RUN npm run db:generate
RUN npm run build --workspace=apps/web

# Production image
FROM node:26-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache openssl && \
    addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/web/.next/standalone ./
COPY --from=builder /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder /app/node_modules/.prisma/client/ ./node_modules/.prisma/client/

USER nextjs
EXPOSE 3000
ENV PORT=3000
CMD ["node", "apps/web/server.js"]
