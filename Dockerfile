# Etapa 1: Dependências de produção (otimizada para cache)
FROM node:22-alpine AS deps

RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copia apenas arquivos necessários para instalar deps (melhor cache)
# O asterisco previne erros caso o pnpm-lock.yaml ainda não tenha sido gerado.
COPY package.json pnpm-lock.yaml* ./

# Instala apenas dependências de produção (mais leve na imagem final)
RUN pnpm fetch --prod

# Instala offline as deps de produção
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --prod --frozen-lockfile --offline

# ====================================================================

# Etapa 2: Build completo (inclui devDependencies para compilar)
FROM node:22-alpine AS builder
RUN corepack enable && corepack prepare pnpm@latest --activate

ARG DATABASE_URL
ARG DIRECT_URL
ENV DATABASE_URL=$DATABASE_URL
ENV DIRECT_URL=$DIRECT_URL

WORKDIR /app

# Copia cache de deps de produção da etapa anterior (economiza tempo)
COPY --from=deps /app/node_modules ./node_modules

# Copia arquivos de configuração essenciais
COPY package.json pnpm-lock.yaml* tsconfig.json ./
COPY prisma ./prisma

# Instala todas as dependências (inclui dev para tsc e prisma)
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm fetch && pnpm install --frozen-lockfile --offline

# Copia o código fonte
COPY . .

# Gera o client Prisma (dentro de node_modules) e compila TypeScript (gera a pasta dist)
RUN pnpm run build

# ====================================================================

# Etapa 3: Imagem final de produção (leve e segura)
FROM node:22-alpine AS runner

# O Prisma Client geralmente precisa da biblioteca OpenSSL para rodar no Alpine
RUN apk add --no-cache openssl

WORKDIR /app

# Cria utilizador não-root por segurança (renomeado de nextjs para apiuser)
RUN addgroup --gid 1001 nodejs && \
    adduser --uid 1001 --ingroup nodejs --disabled-password --gecos "" apiuser
USER apiuser

# Copia apenas o necessário do estágio de build
COPY --from=builder --chown=apiuser:nodejs /app/dist ./dist
# Como o prisma client foi gerado dentro de node_modules no estágio builder,
# copiar o node_modules garante que a API consiga se conectar ao banco.
COPY --from=builder --chown=apiuser:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=apiuser:nodejs /app/package.json ./

COPY --from=builder --chown=apiuser:nodejs /app/prisma ./prisma

COPY --from=builder --chown=apiuser:nodejs /app/prisma.config.ts ./

# Variáveis de ambiente recomendadas
ENV NODE_ENV=production \
    PORT=4000

EXPOSE 4000

# Comando para iniciar a API
CMD ["node", "dist/index.js"]