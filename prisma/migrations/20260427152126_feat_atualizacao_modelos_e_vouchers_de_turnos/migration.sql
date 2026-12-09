/*
  Warnings:

  - You are about to drop the column `carro_id` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to drop the column `data_fim` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to drop the column `data_inicio` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to drop the column `dias_semana` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to drop the column `horario` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to drop the column `motorista_id` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to drop the column `tipo_corrida` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to drop the column `valor_estacionamento` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to drop the column `valor_estacionamento_repasse` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to drop the column `valor_pedagio_repasse` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to drop the column `valor_tempo_parado` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to drop the column `valor_tempo_parado_repasse` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to alter the column `valor_pedagio` on the `modelo_voucher_turno` table. The data in that column could be lost. The data in that column will be cast from `Decimal(10,2)` to `Integer`.
  - Added the required column `unidade_cliente_id` to the `modelo_voucher_turno` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "modelo_voucher_turno" DROP CONSTRAINT "modelo_voucher_turno_carro_id_fkey";

-- DropForeignKey
ALTER TABLE "modelo_voucher_turno" DROP CONSTRAINT "modelo_voucher_turno_motorista_id_fkey";

-- AlterTable
ALTER TABLE "modelo_voucher_turno" DROP COLUMN "carro_id",
DROP COLUMN "data_fim",
DROP COLUMN "data_inicio",
DROP COLUMN "dias_semana",
DROP COLUMN "horario",
DROP COLUMN "motorista_id",
DROP COLUMN "tipo_corrida",
DROP COLUMN "valor_estacionamento",
DROP COLUMN "valor_estacionamento_repasse",
DROP COLUMN "valor_pedagio_repasse",
DROP COLUMN "valor_tempo_parado",
DROP COLUMN "valor_tempo_parado_repasse",
ADD COLUMN     "carroId" INTEGER,
ADD COLUMN     "motoristaId" BIGINT,
ADD COLUMN     "unidade_cliente_id" BIGINT NOT NULL,
ADD COLUMN     "valor_deslocamento" DECIMAL(10,2),
ADD COLUMN     "valor_deslocamento_repasse" DECIMAL(10,2),
ADD COLUMN     "valor_hora_parada" DECIMAL(10,2),
ADD COLUMN     "valor_hora_parada_repasse" DECIMAL(10,2),
ALTER COLUMN "valor_pedagio" SET DATA TYPE INTEGER;

-- CreateTable
CREATE TABLE "modelo_voucher_turno_passageiro" (
    "id" SERIAL NOT NULL,
    "modelo_turno_id" INTEGER NOT NULL,
    "passageiro_id" BIGINT NOT NULL,

    CONSTRAINT "modelo_voucher_turno_passageiro_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "modelo_voucher_turno" ADD CONSTRAINT "modelo_voucher_turno_unidade_cliente_id_fkey" FOREIGN KEY ("unidade_cliente_id") REFERENCES "unidade_empresa_cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modelo_voucher_turno" ADD CONSTRAINT "modelo_voucher_turno_valor_pedagio_fkey" FOREIGN KEY ("valor_pedagio") REFERENCES "pedagio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modelo_voucher_turno" ADD CONSTRAINT "modelo_voucher_turno_motoristaId_fkey" FOREIGN KEY ("motoristaId") REFERENCES "motorista"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modelo_voucher_turno" ADD CONSTRAINT "modelo_voucher_turno_carroId_fkey" FOREIGN KEY ("carroId") REFERENCES "carro"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modelo_voucher_turno_passageiro" ADD CONSTRAINT "modelo_voucher_turno_passageiro_modelo_turno_id_fkey" FOREIGN KEY ("modelo_turno_id") REFERENCES "modelo_voucher_turno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modelo_voucher_turno_passageiro" ADD CONSTRAINT "modelo_voucher_turno_passageiro_passageiro_id_fkey" FOREIGN KEY ("passageiro_id") REFERENCES "passageiro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
