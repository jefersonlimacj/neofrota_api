CREATE TABLE "nota_operadora" (
  "id" SERIAL PRIMARY KEY,
  "operadora_id" BIGINT NOT NULL REFERENCES "operadora"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "numero" VARCHAR(60),
  "emissao" DATE NOT NULL,
  "pagamento" DATE,
  CHECK ("pagamento" IS NULL OR "pagamento" >= "emissao")
);
CREATE INDEX "nota_operadora_operadora_id_emissao_idx" ON "nota_operadora"("operadora_id", "emissao");
ALTER TABLE "nota_operadora" ENABLE ROW LEVEL SECURITY;
