-- AlterTable
ALTER TABLE "voucher" ALTER COLUMN "validador" SET DATA TYPE BIGINT;

-- AddForeignKey
ALTER TABLE "voucher" ADD CONSTRAINT "voucher_validador_fkey" FOREIGN KEY ("validador") REFERENCES "solicitante"("id") ON DELETE SET NULL ON UPDATE CASCADE;
