CREATE TYPE "TributacaoModelo" AS ENUM ('ICMS', 'ISS');

ALTER TABLE "modelo_voucher_fixo" ADD COLUMN "tributacao" "TributacaoModelo";
ALTER TABLE "modelo_voucher_turno" ADD COLUMN "tributacao" "TributacaoModelo";
