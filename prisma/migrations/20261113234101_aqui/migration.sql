-- AlterTable
ALTER TABLE "voucher" ADD COLUMN     "data_hora_validacao" TIMESTAMP(3),
ADD COLUMN     "validacao_cliente" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "validador" INTEGER;
