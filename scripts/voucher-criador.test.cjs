require("ts-node/register/transpile-only");
const test = require("node:test");
const assert = require("node:assert/strict");
const { graphql, buildASTSchema } = require("graphql");
const { typeDefs } = require("../src/graphql/typeDefs");

test("Edição por outro operador preserva a criação mesmo com payload antigo", async () => {
  const original = { id: 12, adminUsuarioId: 3n, dataHoraCriacao: new Date("2026-05-30T10:00:00Z") };
  const voucher = { ...original };
  let historico;
  const tx = {
    adminUsuario: { findUnique: () => ({ id: 7n, operadoraId: 8n, nome: "Editor" }) },
    $queryRaw: (_, contexto) => { historico = JSON.parse(contexto); },
    voucher: {
      count: () => 1,
      update: ({ data }) => {
        for (const [campo, valor] of Object.entries(data)) {
          if (valor !== undefined) voucher[campo] = valor;
        }
      },
      findUnique: () => voucher,
    },
  };
  require.cache[require.resolve("../src/prisma")] = { exports: { prisma: { $transaction: fn => fn(tx) } } };
  require.cache[require.resolve("../src/modulos/admin_usuario/admin_usuarios.resolvers")] = {
    exports: { lerSessao: () => ({ adminUsuarioId: "7" }) },
  };
  const { voucherResolvers } = require("../src/modulos/voucher/voucher.resolvers");
  const schema = buildASTSchema(typeDefs);
  schema.getMutationType().getFields().editarVoucher.resolve = voucherResolvers.Mutation.editarVoucher;
  const resultado = await graphql({
    schema, source: "mutation($input: VoucherUpdateInput!) { editarVoucher(input: $input) { id } }",
    variableValues: { input: {
      id: "12", dataHoraCriacao: "2026-12-20T17:00:00Z", adminUsuarioId: "7", origem: "Nova origem",
    } },
    contextValue: { req: { headers: {} } },
  });
  assert.equal(resultado.errors, undefined);
  assert.deepEqual(voucher, { ...original, origem: "Nova origem" });
  assert.equal(historico.autorId, "7");
  assert.equal(historico.origem, "Edição individual");
});
