require("ts-node/register/transpile-only");
const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { ApolloServer } = require("@apollo/server");
const { expressMiddleware } = require("@as-integrations/express5");
const { typeDefs } = require("../src/graphql/typeDefs");

const motorista = { id: 42n, nome: "Ana", senha: "teste", statusMotorista: true,
  tipoMotorista: "Funcionario", operadoraId: 8n, operadora: { statusOperadora: true } };
let voucher, passageiros, eventos, server, http, url;
const tx = {
  motorista: { findUnique: () => motorista },
  adminUsuario: { findUnique: () => ({ id: 7n, nome: "Operador", operadoraId: 8n }) },
  solicitante: { findUnique: () => ({ id: 9n, nome: "Cliente", statusSolicitante: true,
    empresaClienteId: 12n, empresaCliente: { operadoraId: 8n } }) },
  voucher: {
    findFirst: ({ where }) => where.id === voucher.id && where.motoristaId === voucher.motoristaId &&
      where.status === voucher.status && where.validacaoCliente === voucher.validacaoCliente
      ? { ...voucher, motorista, passageiros } : null,
    updateMany: ({ data }) => { Object.assign(voucher, data); return { count: 1 }; },
    count: ({ where }) => Number(where.operadoraId === 8n && where.id === voucher.id &&
      (!where.empresaClienteId || where.empresaClienteId === 12n)),
    update: ({ data }) => Object.assign(voucher, data),
    findUnique: () => voucher,
  },
  voucherPassageiro: { update: ({ where, data }) => {
    assert.equal(where.voucherId, voucher.id);
    Object.assign(passageiros.find(p => p.id === where.id), data);
  } },
  $queryRaw: (_, contexto) => eventos.push(JSON.parse(contexto)),
};
const prisma = { ...tx, $transaction: fn => fn(tx) };
require.cache[require.resolve("../src/prisma")] = { exports: { prisma } };
const admin = require("../src/modulos/admin_usuario/admin_usuarios.resolvers");
const lerSessao = admin.lerSessao;
admin.lerSessao = valor => valor === "Bearer operador" ? { adminUsuarioId: "7" }
  : valor === "Bearer empresa" ? { solicitanteId: "9" } : lerSessao(valor);
const { motoristaResolvers } = require("../src/modulos/motorista/motoristas.resolvers");
const { voucherResolvers } = require("../src/modulos/voucher/voucher.resolvers");

before(async () => {
  server = new ApolloServer({ typeDefs, resolvers: { Mutation: {
    loginMotorista: motoristaResolvers.Mutation.loginMotorista,
    editarVoucher: voucherResolvers.Mutation.editarVoucher,
  } } });
  await server.start();
  const app = express();
  app.use("/graphql", express.json(), expressMiddleware(server, { context: async ({ req }) => ({ req }) }));
  await new Promise(resolve => { http = app.listen(0, "127.0.0.1", resolve); });
  url = "http://127.0.0.1:" + http.address().port + "/graphql";
});
after(async () => { http?.close(); await server?.stop(); });
beforeEach(() => {
  process.env.CONCLUSAO_LEGADA_ATE = new Date(Date.now() + 60000).toISOString();
  voucher = { id: 21, status: "Aberto", motoristaId: 42n, operadoraId: 8n, validacaoCliente: false,
    valorViagem: 20, valorHoraParada: 4, valorDeslocamento: null, valorPedagio: 1, valorEstacionamento: 8 };
  passageiros = [{ id: 3, passageiroId: 101n }, { id: 4, passageiroId: 102n }];
  eventos = [];
});
async function enviar(query, variables, headers = {}) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify({ query, variables }) });
  return { ...await res.json(), cookie: res.headers.get("set-cookie") };
}
const login = (senha = "teste") => enviar(
  "mutation LoginMotorista($email:String!,$senha:String!){loginMotorista(email:$email,senha:$senha){token}}",
  { email: "teste@example.invalid", senha });
const editar = (headers, input) => enviar(
  "mutation EditarVoucher($input:VoucherUpdateInput!){editarVoucher(input:$input){id}}", { input }, headers);
function conclusao() {
  const agora = new Date().toISOString();
  return { id: "21", assinatura: "data:image/png;base64,iVBORw0KGgo=", dataHoraConclusao: agora,
    qntTempoParado: 0, observacaoMotorista: "Finalizado", status: "Concluido", valorViagem: 999,
    valorEstacionamento: 0, passageiros: passageiros.map((p, i) => ({
      id: String(p.id), passageiroId: String(p.passageiroId), horarioEmbarqueReal: agora,
      statusPresenca: i ? "Ausente" : "Presente", rateio: 999,
    })) };
}
test("login emite sessão restrita e conclusão antiga preserva preços e registra o motorista", async () => {
  const { cookie } = await login();
  assert.match(cookie, /Path=\/graphql.*HttpOnly.*Secure.*SameSite=Strict/);
  const headers = { cookie: cookie.split(";")[0] };
  const r = await editar(headers, conclusao());
  assert.equal(r.errors, undefined);
  assert.equal(r.data.editarVoucher.id, "21");
  assert.equal(voucher.status, "Concluido");
  assert.equal(voucher.valorViagem, 20);
  assert.equal(voucher.valorEstacionamento, 8);
  assert.equal(voucher.assinatura, conclusao().assinatura);
  assert.deepEqual(passageiros.map(p => p.rateio), [25, 0]);
  assert.equal(eventos[0].autorId, "42");
  assert.equal(eventos[0].tela, "AppMotorista");
  assert.equal(eventos[0].origem, "Conclusão pelo app antigo");
  assert.ok((await editar(headers, conclusao())).errors);
});
test("não permite acesso anônimo, sessão inválida, uso como bearer ou após o prazo", async () => {
  assert.equal((await login("incorreta")).cookie, null);
  const cookie = (await login()).cookie.split(";")[0];
  for (const headers of [{}, { cookie: cookie + "x" }, { cookie, authorization: "Bearer invalido" },
    { cookie, "x-neofrota-tela": "Web" }, { authorization: "Bearer " + cookie.split("=")[1] }]) {
    assert.ok((await editar(headers, conclusao())).errors);
  }
  process.env.CONCLUSAO_LEGADA_ATE = "2000-01-01T00:00:00Z";
  assert.equal((await login()).cookie, null);
  assert.ok((await editar({ cookie }, conclusao())).errors);
  assert.equal(eventos.length, 0);
});
test("modo de contingência conclui sem enviar dados de autoria ao histórico", async () => {
  const cookie = (await login()).cookie.split(";")[0];
  const anterior = process.env.HISTORICO_EDICAO_VOUCHER;
  try {
    process.env.HISTORICO_EDICAO_VOUCHER = "false";
    assert.ok((await editar({}, conclusao())).errors);
    assert.equal((await editar({ cookie }, conclusao())).errors, undefined);
    assert.equal(voucher.status, "Concluido");
    assert.deepEqual(eventos, [{ edicao: "sem_historico" }]);
  } finally {
    if (anterior === undefined) delete process.env.HISTORICO_EDICAO_VOUCHER;
    else process.env.HISTORICO_EDICAO_VOUCHER = anterior;
  }
});
test("sessão antiga não edita cadastro, outros motoristas, passageiros ou vouchers fechados", async () => {
  const cookie = (await login()).cookie.split(";")[0];
  const input = conclusao();
  for (const mudanca of [{ origem: "X" }, { status: "Cancelado" }, { assinatura: "" },
    { passageiros: [] }, { passageiros: [input.passageiros[0], input.passageiros[0]] }]) {
    assert.ok((await editar({ cookie }, { ...input, ...mudanca })).errors);
  }
  voucher.motoristaId = 43n;
  assert.ok((await editar({ cookie }, input)).errors);
  voucher.motoristaId = 42n;
  voucher.status = "Cancelado";
  assert.ok((await editar({ cookie }, input)).errors);
  assert.equal(eventos.length, 0);
});
test("app atualizado, operadora e portal preservam autoria mesmo com cookie", async () => {
  const { cookie, data } = await login();
  for (const [token, tela, perfil, id] of [
    [data.loginMotorista.token, "AppMotorista", "Motorista", "42"],
    ["operador", "Web", "Operador", "7"], ["empresa", "PortalCliente", "Solicitante", "9"],
  ]) {
    const r = await editar({ cookie: cookie.split(";")[0], authorization: "Bearer " + token,
      "x-neofrota-tela": tela }, { id: "21", observacao: "edição" });
    assert.equal(r.errors, undefined);
    const evento = eventos.at(-1);
    assert.deepEqual([evento.perfil, evento.autorId, evento.tela, evento.origem], [perfil, id, tela, "Edição individual"]);
  }
});
