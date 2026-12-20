require("ts-node/register/transpile-only");
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { PGlite } = require("@electric-sql/pglite");

test("Conclusão pelo AppMotorista registra o motorista no voucher e na presença", async t => {
  const banco = new PGlite();
  t.after(() => banco.close());
  await banco.exec(`
    CREATE TABLE voucher (id int PRIMARY KEY, operadora_id bigint, status text);
    CREATE TABLE voucher_passageiro (id int PRIMARY KEY, voucher_id int, passageiro_id bigint, status_presenca text);
    INSERT INTO voucher VALUES (21, 5, 'Aberto');
    INSERT INTO voucher_passageiro VALUES (1, 21, 80, 'Agendado');
  `);
  await banco.exec(fs.readFileSync(path.join(__dirname,
    "../prisma/migrations/20261220210000_historico_voucher/migration.sql"), "utf8"));

  require.cache[require.resolve("../src/prisma")] = { exports: { prisma: {} } };
  require.cache[require.resolve("../src/modulos/admin_usuario/admin_usuarios.resolvers")] = {
    exports: { lerSessao: token => token === "Bearer teste" ? { motoristaId: "42" } : undefined },
  };
  const { prepararEdicao } = require("../src/modulos/voucher/historicoVoucher");
  const req = { headers: { authorization: "Bearer teste", "x-neofrota-tela": "AppMotorista" } };
  await banco.transaction(async db => {
    const tx = {
      motorista: { findUnique: ({ where }) => {
        assert.equal(where.id, 42n);
        return { id: 42n, nome: "Ana", operadoraId: 5n, statusMotorista: true };
      } },
      voucher: { count: ({ where }) =>
        Number(where.id === 21 && where.motoristaId === 42n && where.operadoraId === 5n) },
      $queryRaw: (sql, contexto) => db.query(sql.join("$1"), [contexto]),
    };
    await assert.rejects(prepararEdicao(tx, req, 22));
    await prepararEdicao(tx, req, 21);
    await db.exec(`
      UPDATE voucher_passageiro SET status_presenca='Presente' WHERE id=1;
      UPDATE voucher SET status='Concluido' WHERE id=21;
    `);
  });
  const { rows } = await banco.query("SELECT * FROM historico_voucher ORDER BY id");
  assert.equal(rows.length, 2);
  assert.equal(rows[0].transacao, rows[1].transacao);
  for (const evento of rows) {
    assert.equal(evento.voucher_id, 21);
    assert.equal(evento.tela, "AppMotorista");
    assert.equal(evento.perfil, "Motorista");
    assert.equal(String(evento.autor_id), "42");
    assert.equal(evento.autor_nome, "Ana");
  }
  assert.equal(rows[0].alteracoes.status_presenca.depois, "Presente");
  assert.equal(rows[1].alteracoes.status.depois, "Concluido");
});
