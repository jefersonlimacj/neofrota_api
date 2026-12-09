/*
  Warnings:

  - You are about to alter the column `placa` on the `carro` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.

*/
-- DropIndex
DROP INDEX "carro_placa_key";

-- DropIndex
DROP INDEX "passageiro_email_key";

-- AlterTable
ALTER TABLE "carro" ALTER COLUMN "placa" SET DATA TYPE VARCHAR(50);
