CREATE INDEX CONCURRENTLY "voucher_operadora_programacao_id_idx"
ON "voucher" ("operadora_id", "data_hora_programado" DESC, "id" DESC);
