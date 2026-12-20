require("ts-node/register/transpile-only");
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { PGlite } = require("@electric-sql/pglite");

test("Consulta limita o histórico à operadora da sessão e restringe o IP ao Master", async () => {
  const { buildASTSchema, graphql } = require("graphql");
  const { typeDefs } = require("../src/graphql/typeDefs");
  const schema = buildASTSchema(typeDefs);
  let funcao = "Oper";
  const prisma = {
    adminUsuario: { findUnique: ({ where }) => {
      assert.equal(where.id, 77n);
      return { operadoraId: 5n, funcao };
    } },
    historicoVoucher: { findMany: ({ where }) => {
      assert.equal(where.operadoraId, 5n);
      assert.equal(where.voucherId, 21);
      return [{ id: 12n, autorId: 77n, instante: new Date(), ip: "127.0.0.1",
        alteracoes: { status: { antes: "Aberto", depois: "Cancelado" } } }];
    } },
  };
  require.cache[require.resolve("../src/prisma")] = { exports: { prisma } };
  require.cache[require.resolve("../src/modulos/admin_usuario/admin_usuarios.resolvers")] = {
    exports: { obterAdminId: token => { if (!token) throw new Error("Sessão ausente"); return 77n; } },
  };
  const { historicoVoucher } = require("../src/modulos/voucher/historicoVoucher");
  schema.getQueryType().getFields().historicoVoucher.resolve = historicoVoucher;
  const consultar = authorization => graphql({
    schema, source: "{ historicoVoucher(voucherId:21) { id autorId ip alteracoes { campo antes depois } } }",
    contextValue: { req: { headers: { authorization } } },
  });
  assert.ok((await consultar()).errors);
  const resultado = await consultar("sessao");
  assert.equal(resultado.errors, undefined);
  assert.equal(resultado.data.historicoVoucher[0].ip, null);
  assert.equal(resultado.data.historicoVoucher[0].alteracoes[0].depois, "Cancelado");
  funcao = "Master";
  assert.equal((await consultar("sessao")).data.historicoVoucher[0].ip, "127.0.0.1");
});

test("Auditoria no PostgreSQL registra diferenças, contexto, lote e rollback", async t => {
  const banco = new PGlite();
  t.after(() => banco.close());
  await banco.exec(`
    CREATE TABLE voucher (id int PRIMARY KEY, operadora_id bigint, status text, assinatura text, valor numeric);
    CREATE TABLE voucher_passageiro (id int PRIMARY KEY, voucher_id int REFERENCES voucher(id), passageiro_id bigint, rateio numeric);
    INSERT INTO voucher VALUES (1, 10, 'Aberto', NULL, 10), (2, 10, 'Aberto', NULL, 12);
  `);
  await banco.exec(fs.readFileSync(path.join(__dirname, "../prisma/migrations/20261220210000_historico_voucher/migration.sql"), "utf8"));
  const eventos = async () => (await banco.query("SELECT * FROM historico_voucher ORDER BY id")).rows;
  await banco.exec(`
    BEGIN;
    SELECT set_config('neofrota.auditoria','{"perfil":"Operador","autorId":"77","autorNome":"Teste","origem":"Lote","ip":"127.0.0.1"}',true);
    UPDATE voucher SET status='Concluido', assinatura='imagem-privada';
    UPDATE voucher SET status=status;
    INSERT INTO voucher_passageiro VALUES (3, 1, 9007199254740993, 5);
    UPDATE voucher_passageiro SET rateio=0;
    COMMIT;
    BEGIN;
    UPDATE voucher SET valor=50;
    ROLLBACK;
    UPDATE voucher SET valor=0 WHERE id=1;
  `);
  const logs = await eventos();
  assert.equal(logs.length, 5);
  assert.equal(logs[0].transacao, logs[1].transacao);
  assert.equal(logs[0].autor_nome, "Teste");
  assert.equal(logs[0].origem, "Lote");
  assert.equal(logs[0].ip, "127.0.0.1");
  assert.deepEqual(logs[0].alteracoes, {
    status: { antes: "Aberto", depois: "Concluido" },
    assinatura: { antes: null, depois: "Registrada" },
  });
  assert.equal(logs[2].alteracoes.passageiro_id.depois, "9007199254740993");
  assert.deepEqual(logs[3].alteracoes.rateio, { antes: "5", depois: "0" });
  assert.equal(logs[4].autor_id, null);
  assert.deepEqual(logs[4].alteracoes.valor, { antes: "10", depois: "0" });
  await banco.exec("DELETE FROM voucher_passageiro; DELETE FROM voucher WHERE id=1;");
  const depois = await eventos();
  assert.equal(depois.length, 7);
  assert.equal(depois[6].acao, "DELETE");
  assert.equal(depois[6].voucher_id, 1);
});
