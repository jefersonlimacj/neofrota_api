CREATE OR REPLACE FUNCTION registrar_evento_voucher() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  contexto jsonb := NULLIF(current_setting('neofrota.auditoria', true), '')::jsonb;
  anterior jsonb;
  atual jsonb;
  registro jsonb;
  voucher_num integer;
  operadora_num bigint;
  passageiro_num bigint;
  diferencas jsonb;
BEGIN
  IF contexto->>'edicao' = 'sem_historico' THEN RETURN NULL; END IF;
  anterior := CASE WHEN TG_OP = 'INSERT' THEN '{}'::jsonb ELSE to_jsonb(OLD) END;
  atual := CASE WHEN TG_OP = 'DELETE' THEN '{}'::jsonb ELSE to_jsonb(NEW) END;
  registro := CASE WHEN TG_OP = 'INSERT' THEN atual ELSE anterior END;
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
EXCEPTION WHEN OTHERS THEN
  -- A exceção fica restrita à função AFTER. A gravação principal continua
  -- sujeita às restrições, aos conflitos e ao rollback da transação.
  IF contexto->>'edicao' IS DISTINCT FROM 'tolerante'
     OR SQLSTATE IN ('40001', '40P01') THEN
    RAISE;
  END IF;
  RAISE WARNING 'Falha no histórico de edição de voucher (tabela %, operação %, SQLSTATE %)',
    TG_TABLE_NAME, TG_OP, SQLSTATE;
  RETURN NULL;
END;
$$;
