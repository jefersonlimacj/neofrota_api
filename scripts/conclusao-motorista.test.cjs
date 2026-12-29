require("ts-node/register/transpile-only");
const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { ApolloServer } = require("@apollo/server");
const { expressMiddleware } = require("@as-integrations/express5");
const { typeDefs } = require("../src/graphql/typeDefs");

const motorista = { id: 42n, nome: "Ana", email: "teste@example.invalid", senha: "teste", statusMotorista: true,
  tipoMotorista: "Funcionario", operadoraId: 8n, operadora: { statusOperadora: true } };
let voucher, passageiros, eventos, server, http, url, reaberturas;
const tx = {
  historicoVoucher: { findMany: () => reaberturas },
  motorista: { findUnique: () => motorista },
  adminUsuario: { findUnique: () => ({ id: 7n, nome: "Operador", operadoraId: 8n }) },
  solicitante: { findUnique: () => ({ id: 9n, nome: "Cliente", statusSolicitante: true,
    empresaClienteId: 12n, empresaCliente: { operadoraId: 8n } }) },
  voucher: {
    findMany: ({ where }) => {
      assert.deepEqual(where.AND[0], { motoristaId: 42n, operadoraId: 8n });
      return [voucher];
    },
    findFirst: ({ where }) => where.id === voucher.id && where.motoristaId === voucher.motoristaId &&
      where.status.in.includes(voucher.status) && where.operadoraId === voucher.operadoraId &&
      (where.validacaoCliente === undefined || where.validacaoCliente === voucher.validacaoCliente)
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
  server = new ApolloServer({ typeDefs, resolvers: {
    Voucher: {
      valorViagem: voucherResolvers.Voucher.valorViagem,
      valorEstacionamento: voucherResolvers.Voucher.valorEstacionamento,
    },
    Query: { sessaoMotorista: motoristaResolvers.Query.sessaoMotorista, vouchersMotoristaData: voucherResolvers.Query.vouchersMotoristaData }, Mutation: {
    concluirVoucherMotorista: voucherResolvers.Mutation.concluirVoucherMotorista,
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
  Object.assign(motorista, {statusMotorista:true, tipoMotorista:'Funcionario', operadoraId:8n});
  motorista.operadora.statusOperadora = true;
  voucher = { id: 21, status: "Aberto", motoristaId: 42n, operadoraId: 8n, validacaoCliente: false,
    valorViagem: 20, valorHoraParada: 4, valorDeslocamento: null, valorPedagio: 1, valorEstacionamento: 8 };
  passageiros = [{ id: 3, passageiroId: 101n }, { id: 4, passageiroId: 102n }];
  eventos = [];
  reaberturas = [];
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
const headers = async () => ({authorization: "Bearer " + (await login()).data.loginMotorista.token});
const sessao = h => enviar("{sessaoMotorista{motoristaId operadoraId email tipoMotorista}}", {}, h);
const concluir = (h, input) => enviar(
  "mutation Concluir($input:ConclusaoMotoristaInput!){concluirVoucherMotorista(input:$input){id}}", {input}, h);
function conclusao() {
  const agora = new Date().toISOString();
  return {id:"21", assinatura:"data:image/png;base64,iVBORw0KGgo=", dataHoraConclusao:agora,
    qntTempoParado:2, observacaoMotorista:"Finalizado", passageiros:passageiros.map((p,i)=>({
      id:String(p.id), passageiroId:String(p.passageiroId), horarioEmbarqueReal:agora,
      statusPresenca:i ? "Ausente":"Presente",
    }))};
}
test("acesso salvo valida o perfil atual e o vínculo com a operadora", async () => {
  assert.ok((await login("incorreta")).errors);
  const r = await login();
  assert.equal(r.cookie, null);
  const h = {authorization:"Bearer "+r.data.loginMotorista.token};
  const viagens = id => enviar("{vouchersMotoristaData(motoristaId:" + id + ",diaSelecionado:\"2026-12-20\"){id}}",{},h);
  assert.equal((await viagens(42)).data.vouchersMotoristaData[0].id,"21");
  assert.ok((await viagens(43)).errors);
  assert.equal((await sessao(h)).data.sessaoMotorista.tipoMotorista, "Funcionario");
  motorista.tipoMotorista = "Agregado";
  assert.equal((await sessao(h)).data.sessaoMotorista.tipoMotorista, "Agregado");
  motorista.operadoraId = 9n;
  assert.equal((await sessao(h)).data.sessaoMotorista, null);
  assert.ok((await concluir(h, conclusao())).errors);
});
test("bloqueio de motorista ou operadora invalida o acesso salvo e impede a assinatura", async () => {
  const h = await headers();
  for (const alterar of [()=>motorista.statusMotorista=false,()=>motorista.operadora.statusOperadora=false,
    ()=>motorista.tipoMotorista="Excluido"]) {
    alterar();
    assert.equal((await sessao(h)).data.sessaoMotorista, null);
    assert.ok((await concluir(h,conclusao())).errors);
    assert.ok((await login()).errors);
    motorista.statusMotorista=true;
    motorista.operadora.statusOperadora=true;
  }
  assert.equal(eventos.length,0);
});
test("somente a sessão validada permite concluir e consultar as próprias viagens",async()=>{
  for (const h of [{}, {cookie:"teste=abc"}, {authorization:"Bearer invalido"}]) {
    assert.equal((await sessao(h)).data.sessaoMotorista,null);
    assert.ok((await concluir(h,conclusao())).errors);
    assert.ok((await editar(h,{id:"21",status:"Concluido"})).errors);
    assert.ok((await enviar('{vouchersMotoristaData(motoristaId:"42",diaSelecionado:"2026-12-20"){id}}',{},h)).errors);
  }
  assert.equal(eventos.length,0);
});
for (const tipo of ["Funcionario","Agregado"]) test(tipo+" usa somente concluirVoucherMotorista", async()=>{
  motorista.tipoMotorista=tipo;
  const h=await headers();
  assert.ok((await editar(h,{id:"21", status:"Concluido"})).errors);
  const input=conclusao();
  for (const dados of [{valorViagem:999},{status:"Cancelado"},{assinatura:""},{passageiros:[]},
      {passageiros:[input.passageiros[0],input.passageiros[0]]}]) {
    assert.ok((await concluir(h,{...input,...dados})).errors);
  }
  voucher.motoristaId=43n;
  assert.ok((await concluir(h,input)).errors);
  voucher.motoristaId=42n;
  assert.equal(eventos.length,0);
  const r=await concluir(h,input);
  assert.equal(r.errors,undefined);
  assert.equal(r.data.concluirVoucherMotorista.id,"21");
  assert.equal(voucher.status,"Concluido");
  assert.equal(voucher.qntTempoParado,2);
  assert.equal(voucher.observacaoMotorista,"Finalizado");
  assert.equal(voucher.valorViagem,20);
  assert.equal(voucher.valorEstacionamento,8);
  assert.deepEqual(passageiros.map(p=>p.rateio),[25,0]);
  assert.equal(eventos[0].autorId,"42");
  assert.equal(eventos[0].tela,"AppMotorista");
  assert.equal((await concluir(h,input)).data.concluirVoucherMotorista.id,"21");
  assert.equal(eventos.length,1);
  assert.ok((await concluir(h,{...input,assinatura:"data:image/png;base64,AAAA"})).errors);
});
test("uma assinatura anterior não fecha o voucher depois da reabertura", async () => {
  const h = await headers();
  const input = { ...conclusao(), reaberturaId: "0" };
  assert.equal((await concluir(h, input)).errors, undefined);
  voucher.validacaoCliente = true;
  assert.equal((await concluir(h, input)).errors, undefined);
  const outra = { ...input, assinatura: "data:image/png;base64,AAAA" };
  assert.equal((await concluir(h, outra)).errors[0].extensions.code, "VOUCHER_JA_ASSINADO");
  voucher.validacaoCliente = false;
  voucher.status = "Aberto";
  voucher.dataHoraConclusao = null;
  voucher.assinatura = null;
  reaberturas = [{ voucherId: 21, id: 47n, instante: new Date(Date.now() + 1000) }];
  for (const anterior of [input, outra, { ...outra, reaberturaId: undefined }]) {
    assert.equal((await concluir(h, anterior)).errors[0].extensions.code, "VOUCHER_REABERTO");
  }
  assert.equal(voucher.status, "Aberto");
  assert.equal(eventos.length, 1);
  const nova = { ...outra, reaberturaId: "47" };
  assert.equal((await concluir(h, nova)).errors, undefined);
  assert.equal(voucher.assinatura, nova.assinatura);
  assert.equal(eventos.length, 2);
});
test("operadora e portal preservam a edição e autoria",async()=>{
  for (const [token,tela,perfil,id] of [
    ["operador","Web","Operador","7"],["empresa","PortalCliente","Solicitante","9"],
  ]) {
    const r=await editar({authorization:"Bearer "+token,"x-neofrota-tela":tela},{id:"21",observacao:"edição"});
    assert.equal(r.errors,undefined);
    const evento=eventos.at(-1);
    assert.deepEqual([evento.perfil,evento.autorId,evento.tela],[perfil,id,tela]);
  }
});

test("valores são ocultados na resposta GraphQL do funcionário e respeitam a mudança de perfil", async () => {
  const h = await headers();
  const consultar = () => enviar(
    '{vouchersMotoristaData(motoristaId:"42",diaSelecionado:"2026-12-20"){id valorViagem valorEstacionamento}}',
    {}, h);
  let resposta = await consultar();
  assert.equal(resposta.errors, undefined);
  assert.deepEqual(resposta.data.vouchersMotoristaData[0], {
    id: "21", valorViagem: null, valorEstacionamento: null,
  });
  motorista.tipoMotorista = "Agregado";
  resposta = await consultar();
  assert.equal(resposta.errors, undefined);
  assert.deepEqual(resposta.data.vouchersMotoristaData[0], {
    id: "21", valorViagem: 20, valorEstacionamento: 8,
  });
  motorista.tipoMotorista = "Funcionario";
  resposta = await consultar();
  assert.equal(resposta.errors, undefined);
  assert.equal(resposta.data.vouchersMotoristaData[0].valorViagem, null);
});
