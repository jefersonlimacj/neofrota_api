require("ts-node/register/transpile-only");
const test = require("node:test");
const assert = require("node:assert/strict");
const { graphql, buildASTSchema } = require("graphql");
const { typeDefs } = require("../src/graphql/typeDefs");

test("Edição em massa respeita a seleção, os campos e a transação", async () => {
  const schema = buildASTSchema(typeDefs);
  const base = {
    adminUsuarioId: 3n, dataHoraCriacao: new Date("2026-05-30T10:00:00Z"),
    operadoraId: 8n, empresaClienteId: 1n, unidadeClienteId: 2n, motoristaId: 10n,
    observacaoMotorista: "original", natureza: "Extra", valorViagem: 91,
  };
  let rows = [
    { ...base, id: 1, tipoCorrida: "Entrada", dataHoraProgramado: new Date("2026-06-01T08:00:10Z") },
    { ...base, id: 2, tipoCorrida: "Saida", dataHoraProgramado: new Date("2026-06-02T18:20:30Z") },
    { ...base, id: 3, operadoraId: 9n },
  ];
  let falhar = false;
  const prisma = {
    async $transaction(fn) {
      const copia = structuredClone(rows);
      const filtrar = where => copia.filter(v => v.operadoraId === where.operadoraId && where.id.in.includes(v.id));
      const resultado = await fn({
        $queryRaw: async (_, contexto) => {
          assert.equal(JSON.parse(contexto).autorId, "7");
          assert.equal(JSON.parse(contexto).origem, "Edição em massa");
        },
        adminUsuario: { findUnique: () => ({ operadoraId: 8n }) },
        modeloVoucherTurno: { count: ({ where }) => Number(where.id === 4 && where.operadoraId === 8n) },
        voucher: {
          findMany: ({ where }) => filtrar(where),
          updateMany: ({ where, data }) => {
            const itens = filtrar(where);
            if (falhar && itens.some(v => v.id === 2)) throw new Error("Falha simulada");
            for (const v of itens) Object.assign(v, data);
            return { count: itens.length };
          },
        },
      });
      rows = copia;
      return resultado;
    },
  };
  require.cache[require.resolve("../src/prisma")] = { exports: { prisma } };
  require.cache[require.resolve("../src/modulos/admin_usuario/admin_usuarios.resolvers")] = {
    exports: { obterAdminId: () => 7n },
  };
  const { editarVouchersEmMassa } = require("../src/modulos/voucher/editarVouchersEmMassa");
  schema.getMutationType().getFields().editarVouchersEmMassa.resolve = editarVouchersEmMassa;
  const executar = input => graphql({
    schema, source: "mutation($input: EditarVouchersEmMassaInput!) { editarVouchersEmMassa(input:$input) { count } }",
    variableValues: { input: { ids: [1, 2], ...input } },
    contextValue: { req: { headers: {} } },
  });
  const original = structuredClone(rows);
  for (const input of [{}, { ids: [], status: "Aberto" }, { ids: [1, 3], valorViagem: 100 },
    { observacaoMotorista: "inválido" }, { dataProgramada: "2026-02-30" }, { horaProgramada: "24:00" },
    { valorViagem: 1.234 }, { modeloId: 4 }, { natureza: "Turno", modeloId: 5 }]) {
    assert.ok((await executar(input)).errors);
    assert.deepEqual(rows, original);
  }
  falhar = true;
  assert.match((await executar({ horaProgramada: "13:15" })).errors[0].message, /Falha simulada/);
  assert.deepEqual(rows, original);
  falhar = false;
  const r = await executar({ dataProgramada: "2026-07-03", valorViagem: 0, origem: "A", origemSaida: "B" });
  assert.equal(r.errors, undefined);
  assert.equal(r.data.editarVouchersEmMassa.count, 2);
  assert.deepEqual(rows[0], { ...original[0], dataHoraProgramado: new Date("2026-07-03T08:00:10Z"), valorViagem: 0, origem: "A" });
  assert.deepEqual(rows[1], { ...original[1], dataHoraProgramado: new Date("2026-07-03T18:20:30Z"), valorViagem: 0, origem: "B" });
  rows = structuredClone(original);
  assert.equal((await executar({ horaProgramada: "00:00" })).errors, undefined);
  assert.equal(rows[0].dataHoraProgramado.toISOString(), "2026-06-01T00:00:10.000Z");
  assert.equal(rows[1].dataHoraProgramado.toISOString(), "2026-06-02T00:00:30.000Z");
  const anterior = structuredClone(rows);
  assert.equal((await executar({ ids: [1], natureza: "Turno", modeloId: 4 })).errors, undefined);
  assert.deepEqual(rows[0], { ...anterior[0], natureza: "Turno", modeloTurnoId: 4 });
  assert.deepEqual(rows.slice(1), anterior.slice(1));
});
