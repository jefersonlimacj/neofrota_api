ALTER TABLE "nota_operadora" ADD COLUMN "valor" DECIMAL(12,2) CHECK ("valor" > 0);
