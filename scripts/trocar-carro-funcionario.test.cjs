require("ts-node/register/transpile-only");
const test = require("node:test");
const assert = require("node:assert/strict");
const { buildASTSchema, graphql } = require("graphql");
const { typeDefs } = require("../src/graphql/typeDefs");
const schema = buildASTSchema(typeDefs);
let carros;
const prisma = {
  async $transaction(fn, options) {
    assert.equal(options.isolationLevel, "Serializable");
    const copia = structuredClone(carros);
    await fn({
      motorista: { findUnique: ({ where }) => ({
        tipoMotorista: where.id === 1n ? "Agregado" : "Funcionario",
        operadoraId: 10n, statusMotorista: true,
      }) },
      relacaoAgrdFunc: { count: ({ where }) => {
        assert.equal(where.agregadoId, 1n);
        assert.equal(where.motoristaComoFuncionario.operadoraId, 10n);
        return where.funcionarioId.in.filter(id => [2n, 3n].includes(id)).length;
      } },
      carro: {
        findMany: ({ where: { OR: [alvo, equipe] } }) =>
          copia.filter(c => c.id === alvo.id || equipe.motoristaId.in.includes(c.motoristaId)),
        update: ({ where, data }) => Object.assign(copia.find(c => c.id === where.id), data),
      },
    });
    carros = copia;
    return true;
  },
};
require.cache[require.resolve("../src/prisma")] = { exports: { prisma } };
require.cache[require.resolve("../src/modulos/admin_usuario/admin_usuarios.resolvers")] = {
  exports: { lerSessao: id => id && { motoristaId: id } },
};
const { carroResolvers } = require("../src/modulos/carro/carro.resolvers");
schema.getMutationType().getFields().trocarCarroFuncionario.resolve = carroResolvers.Mutation.trocarCarroFuncionario;
const trocar = (args, authorization = "1") => graphql({
  schema, source: "mutation { trocarCarroFuncionario(" + args + ") }",
  contextValue: { req: { headers: { authorization } } },
});
test.beforeEach(() => {
  carros = [2n, 3n, null, null].map((motoristaId, i) => ({
    id: i + 1, motoristaId, agregadoId: i === 3 ? 9n : 1n, operadoraId: 10n,
  }));
});
test("atribui o livre e libera o carro antigo", async () => {
  const r = await trocar("funcionarioId:2, carroAtualId:1, carroId:3");
  assert.equal(r.errors, undefined);
  assert.deepEqual(carros.map(c => c.motoristaId), [null, 3n, 2n, null]);
});
test("permuta somente com o segundo funcionário confirmado", async () => {
  const r = await trocar("funcionarioId:2, carroAtualId:1, carroId:2, outroFuncionarioId:3");
  assert.equal(r.errors, undefined);
  assert.deepEqual(carros.map(c => c.motoristaId), [3n, 2n, null, null]);
});
test("vincula funcionário sem veículo", async () => {
  carros[0].motoristaId = null;
  assert.equal((await trocar("funcionarioId:2, carroId:3")).errors, undefined);
  assert.equal(carros[2].motoristaId, 2n);
});
test("agregado escolhe um carro livre e libera o próprio", async () => {
  carros[0].motoristaId = 1n;
  const r = await trocar("funcionarioId:1, carroAtualId:1, carroId:3");
  assert.equal(r.errors, undefined);
  assert.deepEqual(carros.map(c => c.motoristaId), [null, 3n, 1n, null]);
});
test("agregado permuta o próprio veículo com um funcionário da equipe", async () => {
  carros[0].motoristaId = 1n;
  const r = await trocar("funcionarioId:1, carroAtualId:1, carroId:2, outroFuncionarioId:3");
  assert.equal(r.errors, undefined);
  assert.deepEqual(carros.map(c => c.motoristaId), [3n, 1n, null, null]);
});
test("troca pelo perfil não permite permuta externa ou vínculo desatualizado", async () => {
  carros[0].motoristaId = 1n;
  carros[1].motoristaId = 9n;
  const antes = structuredClone(carros);
  for (const args of ["carroAtualId:1, carroId:2, outroFuncionarioId:9",
    "carroAtualId:1, carroId:4", "carroId:3"]) {
    assert.ok((await trocar("funcionarioId:1, " + args)).errors);
    assert.deepEqual(carros, antes);
  }
});
test("rejeita sessão inválida, vínculo externo e seleção desatualizada", async () => {
  const antes = structuredClone(carros);
  const args = "funcionarioId:2, carroAtualId:1, carroId:3";
  for (const [input, id] of [[args, ""], [args, "2"], ["funcionarioId:9, carroId:3"],
    ["funcionarioId:2, carroAtualId:1, carroId:4"], ["funcionarioId:2, carroId:3"],
    ["funcionarioId:2, carroAtualId:1, carroId:2"]]) {
    assert.ok((await trocar(input, id)).errors);
    assert.deepEqual(carros, antes);
  }
});
