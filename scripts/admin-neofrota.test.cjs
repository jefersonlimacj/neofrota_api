require("ts-node/register/transpile-only");
const test = require("node:test");
const assert = require("node:assert/strict");
const { graphql, buildASTSchema, assertValidSchema } = require("graphql");
const { typeDefs } = require("../src/graphql/typeDefs");
const { makeExecutableSchema } = require("@graphql-tools/schema");

test("AdminNeofrota: autenticação, perfis e revogação", async () => {
  assertValidSchema(buildASTSchema(typeDefs));
  const rows = [];
  const find = where => rows.find(row => Object.entries(where).every(([k, v]) =>
    k === "expira" ? row[k] > v.gt : row[k] === v));
  const contas = {
    async findUnique({ where }) { return find(where); },
    async findMany() { return rows; },
    async create({ data }) {
      const row = { id: rows.length + 1, ativo: true, criadoEm: new Date(), ...data };
      rows.push(row);
      return row;
    },
    async update({ where, data }) {
      const row = find(where);
      for (const [k,v] of Object.entries(data)) if (v !== undefined) row[k] = v;
      return row;
    },
    async updateMany(args) { return this.update(args); },
  };
  const path = require.resolve("../src/prisma");
  const empresa = { id: 10n, statusOperadora: true };
  const operadora = { async update({ where, data }) {
    assert.equal(where.id, empresa.id);
    return Object.assign(empresa, data);
  }};
  const vinculado = { async findUnique({ include }) {
    assert.equal(include.operadora.select.statusOperadora, true);
    return { senha: "senha-de-teste", operadora: empresa };
  }};
  require.cache[path] = { exports: { prisma: {
    adminNeofrota: contas, operadora, adminUsuario: vinculado,
    motorista: vinculado, solicitante: vinculado,
  } } };
  const { hashSenha } = require("../src/modulos/admin_neofrota/auth");
  const { adminNeofrotaResolvers } = require("../src/modulos/admin_neofrota/admin_neofrota.resolvers");
  const { operadoraResolvers } = require("../src/modulos/operadora/operadoras.resolvers");
  const schema = makeExecutableSchema({ typeDefs, resolvers: [adminNeofrotaResolvers, operadoraResolvers] });
  const run = (source, token = "") => graphql({
    schema, source, contextValue: { req: { headers: { authorization: "Bearer " + token } } },
  });
  const login = async email => (await run('mutation { loginAdminNeofrota(email:"' + email +
    '",senha:"senha-de-teste"){token} }')).data.loginAdminNeofrota.token;
  await contas.create({ data: { perfil: "owner", email: "a@test.local", senhaHash: await hashSenha("senha-de-teste") } });
  const lista = "{ adminNeofrotas { id } }";
  assert.equal((await run(lista)).errors[0].extensions.code, "UNAUTHENTICATED");
  const owner = await login("a@test.local");
  assert.notEqual(owner, rows[0].sessao);
  const criar = 'mutation { createAdminNeofrota(data:{nome:"B",email:"b@test.local",senha:"senha-de-teste"}) { perfil } }';
  assert.equal((await run(criar, owner)).data.createAdminNeofrota.perfil, "seller");
  const seller = await login("b@test.local");
  const db = require("../src/prisma").prisma;
  const notas = [];
  db.operadora.findUnique = async ({where}) => ({ notas: notas.filter(n => n.operadoraId === where.id) });
  db.voucher = { async groupBy({where}) {
    assert.equal(where.operadoraId, 10n);
    return [{ natureza: "Extra", _count: { _all: 5 } }];
  }};
  db.motorista = { ...vinculado, async findMany({where}) {
    assert.equal(where.operadoraId, 10n);
    return [{ vCnh: null }, { vCnh: new Date("2000-01-01") }];
  }};
  db.notaOperadora = {
    async create({data}) { notas.push({id: 1, ...data}); return notas[0]; },
    async update({where, data}) {
      const nota = notas.find(n => n.id === where.id && n.operadoraId === where.operadoraId);
      if (!nota) throw {code: "P2025"};
      return Object.assign(nota, data);
    },
  };
  const perfil = "{perfilOperadora(operadoraId:10){ vouchers { Fixo Extra Turno } motoristas { vencida semdata } notas { emissao pagamento } }}";
  const registrar = 'mutation { salvarNotaOperadora(operadoraId:10,data:{emissao:"2026-12-01",valor:"1.234,56"}){id pagamento valor} }';
  for (const op of [perfil, registrar]) assert.equal((await run(op)).errors[0].extensions.code, "UNAUTHENTICATED");
  for (const valor of ["", "0", "-1", "12,345", "10000000000"]) {
    assert.equal((await run(registrar.replace("1.234,56", valor), seller)).errors[0].extensions.code, "BAD_USER_INPUT");
  }
  const nova = (await run(registrar, seller)).data.salvarNotaOperadora;
  assert.equal(nova.pagamento, null);
  assert.equal(nova.valor, "1234.56");
  const pagar = 'mutation { salvarNotaOperadora(operadoraId:10,id:1,data:{emissao:"2026-12-01",pagamento:"2026-12-03"}){pagamento} }';
  for (const op of [pagar.replace("Id:10","Id:11"), pagar.replace("12-03","11-30"), pagar.replace("12-03","02-30")])
    assert.equal((await run(op, owner)).errors[0].extensions.code, "BAD_USER_INPUT");
  assert.equal(notas[0].pagamento, null);
  assert.equal((await run(pagar, owner)).data.salvarNotaOperadora.pagamento, "2026-12-03");
  assert.equal(notas[0].valor.toFixed(2), "1234.56");
  const corrigir = pagar.replace("data:{", 'data:{valor:"0,01",').replace("{pagamento}", "{valor}");
  assert.equal((await run(corrigir, owner)).data.salvarNotaOperadora.valor, "0.01");
  const resumo = (await run(perfil, seller)).data.perfilOperadora;
  assert.deepEqual({...resumo.vouchers}, {Fixo:0, Extra:5, Turno:0});
  assert.deepEqual({...resumo.motoristas}, {vencida:1, semdata:1});
  assert.equal(resumo.notas[0].emissao, "2026-12-01");
  const { classificadorCnh } = require("../src/modulos/motorista/controleMotoristas");
  const classificar = classificadorCnh(new Date("2026-12-02T01:00:00Z"));
  assert.deepEqual(["2026-11-30","2026-12-01","2026-12-31","2027-01-01"].map(d => classificar(new Date(d))),
    ["vencida","avencer","avencer","valida"]);
  for (const ativa of [false, true]) {
    const op = `mutation { definirStatusOperadora(id:10, ativa:${ativa}) { statusOperadora } }`;
    assert.equal((await run(op)).errors[0].extensions.code, "UNAUTHENTICATED");
    assert.equal((await run(op, seller)).errors[0].extensions.code, "FORBIDDEN");
    assert.equal(empresa.statusOperadora, !ativa);
    assert.equal((await run(op, owner)).data.definirStatusOperadora.statusOperadora, ativa);
    if (!ativa) {
      const logins = [
        require("../src/modulos/admin_usuario/admin_usuarios.resolvers").adminUsuarioResolvers.Mutation.login,
        require("../src/modulos/motorista/motoristas.resolvers").motoristaResolvers.Mutation.loginMotorista,
        require("../src/modulos/solicitante/solicitante.resolvers").solicitanteResolvers.Mutation.loginSolicitante,
      ];
      for (const entrar of logins) {
        await assert.rejects(entrar(null, { email: "teste@test.local", senha: "senha-de-teste" }), /Operadora desativada/);
      }
    }
  }
  assert.equal(schema.getType("OperadoraInput").getFields().statusOperadora, undefined);
  for (const op of [lista, criar]) assert.equal((await run(op, seller)).errors[0].extensions.code, "FORBIDDEN");
  assert.equal((await run('{ meuAdminNeofrota { perfil } }', seller)).data.meuAdminNeofrota.perfil, "seller");
  const desativar = 'mutation { updateAdminNeofrota(id:2,data:{ativo:false}) { ativo } }';
  assert.equal((await run(desativar, owner)).data.updateAdminNeofrota.ativo, false);
  assert.equal((await run(lista, seller)).errors[0].extensions.code, "UNAUTHENTICATED");
  assert.equal((await run("mutation { logoutAdminNeofrota }", owner)).data.logoutAdminNeofrota, true);
  assert.equal((await run(lista, owner)).errors[0].extensions.code, "UNAUTHENTICATED");
});
