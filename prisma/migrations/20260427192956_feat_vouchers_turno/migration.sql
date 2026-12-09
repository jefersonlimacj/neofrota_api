/*
  Warnings:

  - You are about to drop the column `carroId` on the `modelo_voucher_turno` table. All the data in the column will be lost.
  - You are about to drop the column `motoristaId` on the `modelo_voucher_turno` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "modelo_voucher_turno" DROP CONSTRAINT "modelo_voucher_turno_carroId_fkey";

-- DropForeignKey
ALTER TABLE "modelo_voucher_turno" DROP CONSTRAINT "modelo_voucher_turno_motoristaId_fkey";

-- AlterTable
ALTER TABLE "modelo_voucher_turno" DROP COLUMN "carroId",
DROP COLUMN "motoristaId";
