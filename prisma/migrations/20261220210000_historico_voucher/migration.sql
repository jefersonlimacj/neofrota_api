BEGIN;
CREATE TABLE "historico_voucher" (
  "id" BIGSERIAL PRIMARY KEY,
  "operadora_id" BIGINT NOT NULL,
  "voucher_id" INTEGER NOT NULL,
  "instante" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "transacao" TEXT NOT NULL,
  "acao" TEXT NOT NULL,
  "passageiro_id" BIGINT,
  "perfil" TEXT NOT NULL,
  "autor_id" BIGINT,
  "autor_nome" TEXT,
  "origem" TEXT NOT NULL,
  "tela" TEXT,
  "ip" TEXT,
  "alteracoes" JSONB NOT NULL
);
CREATE INDEX "historico_voucher_operadora_id_voucher_id_id_idx"
  ON "historico_voucher" ("operadora_id", "voucher_id", "id");

CREATE FUNCTION registrar_evento_voucher() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  contexto jsonb := NULLIF(current_setting('neofrota.auditoria', true), '')::jsonb;
  anterior jsonb := CASE WHEN TG_OP = 'INSERT' THEN '{}'::jsonb ELSE to_jsonb(OLD) END;
  atual jsonb := CASE WHEN TG_OP = 'DELETE' THEN '{}'::jsonb ELSE to_jsonb(NEW) END;
  registro jsonb := CASE WHEN TG_OP = 'INSERT' THEN atual ELSE anterior END;
  voucher_num integer;
  operadora_num bigint;
  passageiro_num bigint;
  diferencas jsonb;
BEGIN
  IF TG_TABLE_NAME = 'voucher' THEN
    voucher_num := (registro->>'id')::integer;
    operadora_num := (registro->>'operadora_id')::bigint;
  ELSE
    voucher_num := (registro->>'voucher_id')::integer;
    passageiro_num := (registro->>'passageiro_id')::bigint;
    SELECT operadora_id INTO STRICT operadora_num FROM voucher WHERE id = voucher_num;
  END IF;

  -- Valores em texto preservam IDs bigint. Não persistir a imagem da assinatura.
  SELECT jsonb_object_agg(campo, jsonb_build_object(
    'antes', CASE WHEN campo = 'assinatura' AND anterior->>campo IS NOT NULL THEN 'Registrada' ELSE anterior->>campo END,
    'depois', CASE WHEN campo = 'assinatura' AND atual->>campo IS NOT NULL THEN 'Registrada' ELSE atual->>campo END
  )) INTO diferencas
  FROM jsonb_object_keys(anterior || atual) AS campos(campo)
  WHERE campo NOT IN ('id', 'voucher_id')
    AND (anterior->>campo) IS DISTINCT FROM (atual->>campo);

  IF TG_OP = 'UPDATE' AND diferencas IS NULL THEN RETURN NULL; END IF;
  INSERT INTO historico_voucher
    (operadora_id, voucher_id, transacao, acao, passageiro_id, perfil, autor_id, autor_nome, origem, tela, ip, alteracoes)
  VALUES (operadora_num, voucher_num, txid_current()::text, TG_OP, passageiro_num,
    COALESCE(contexto->>'perfil', 'Desconhecido'), (contexto->>'autorId')::bigint, contexto->>'autorNome',
    COALESCE(contexto->>'origem', 'Banco de dados'), contexto->>'tela',
    COALESCE(contexto->>'ip', CASE WHEN contexto IS NULL THEN host(inet_client_addr()) END),
    COALESCE(diferencas, '{}'::jsonb));
  RETURN NULL;
END;
$$;

CREATE TRIGGER auditar_voucher AFTER INSERT OR UPDATE OR DELETE ON voucher
  FOR EACH ROW EXECUTE FUNCTION registrar_evento_voucher();
CREATE TRIGGER auditar_voucher_passageiro AFTER INSERT OR UPDATE OR DELETE ON voucher_passageiro
  FOR EACH ROW EXECUTE FUNCTION registrar_evento_voucher();
COMMIT;
