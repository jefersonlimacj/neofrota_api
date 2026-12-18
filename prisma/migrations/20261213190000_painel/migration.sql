CREATE TYPE "PerfilAdminNeofrota" AS ENUM ('owner', 'seller');
CREATE TABLE "admin_neofrota" (
  "id" SERIAL PRIMARY KEY,
  "nome" VARCHAR(120) NOT NULL,
  "email" VARCHAR(255) NOT NULL UNIQUE,
  "senha_hash" TEXT NOT NULL,
  "perfil" "PerfilAdminNeofrota" NOT NULL,
  "ativo" BOOLEAN NOT NULL DEFAULT true,
  "sessao" TEXT UNIQUE,
  "expira" TIMESTAMP(3),
  "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE "admin_neofrota" ENABLE ROW LEVEL SECURITY;
