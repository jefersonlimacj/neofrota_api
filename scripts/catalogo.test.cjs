require("ts-node/register/transpile-only");
const test = require("node:test");
const assert = require("node:assert/strict");
const { graphql, validate, parse } = require("graphql");
const { makeExecutableSchema } = require("@graphql-tools/schema");
const { typeDefs } = require("../src/graphql/typeDefs");
const { createHash } = require("node:crypto");

test("Catálogo global e publicação de PNG", async t => {
  const marcas = [], modelos = [];
  const owner = "a".repeat(64), seller = "b".repeat(64);
  const hash = token => createHash("sha256").update(token).digest("hex");
  const db = {
    adminNeofrota: { async findUnique({where}) {
      return { perfil: where.sessao === hash(owner) ? "owner" : "seller" };
    }},
    marca: {
      async findMany() { return marcas.map(m => ({...m, modelo: modelos})); },
      async findUnique() { return marcas[0]; },
      async create({data}) { marcas.push({ ...data, id: 1 }); return marcas[0]; },
    },
    modelo: {
      async findMany() { return modelos; },
      async findUnique() { return modelos[0]; },
      async create({data}) { modelos.push({ ...data, id: 2, marca: marcas[0] }); return modelos[0]; },
    },
    $transaction: async f => f(db),
  };
  require.cache[require.resolve("../src/prisma")] = { exports: { prisma: db } };
  const { adminNeofrotaResolvers } = require("../src/modulos/admin_neofrota/admin_neofrota.resolvers");
  const { enviarFoto, verificarOwner } = require("../src/modulos/admin_neofrota/catalogo");
  const schema = makeExecutableSchema({ typeDefs, resolvers: adminNeofrotaResolvers });
  const req = token => ({ headers: { authorization: "Bearer " + token } });
  const run = (source, token) => graphql({ schema, source, contextValue: {req: req(token)} });
  const marca = 'mutation { cadastrarMarca(nome:"BYD") { id } }';
  const modelo = 'mutation { cadastrarModelo(marcaId:1,nome:"Dolphin Mini") { id } }';
  for (const op of [marca, modelo]) {
    assert.equal((await run(op, seller)).errors[0].extensions.code, "FORBIDDEN");
    assert.equal((await run(op, owner)).errors, undefined);
    assert.equal((await run(op, owner)).errors[0].extensions.code, "BAD_USER_INPUT");
  }
  const query = "{catalogoCarros{avisoFotos cores marcas{id nome modelos{id nome pasta fotosPorCor{cor versao}}}}}";
  process.env.SUPABASE_URL = "https://mock.invalid";
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const semChave = (await run(query, seller)).data.catalogoCarros;
  assert.match(semChave.avisoFotos, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.equal(semChave.marcas[0].modelos[0].pasta, "byd/dolphin_mini");
  process.env.SUPABASE_SERVICE_ROLE_KEY = "teste";
  const lista = t.mock.method(global, "fetch", async () => new Response(null, {status:403}));
  assert.match((await run(query, seller)).data.catalogoCarros.avisoFotos, /403/);
  lista.mock.mockImplementation(async () => { throw new DOMException("timeout", "TimeoutError"); });
  assert.match((await run(query, seller)).data.catalogoCarros.avisoFotos, /tempo limite/);
  lista.mock.mockImplementation(async (_, op) => {
    const {cursor} = JSON.parse(op.body);
    return Response.json({ objects: [{ name: "carros/byd/dolphin_mini/" + (cursor ? "azul" : "preto") + ".png",
      updated_at: "2026-12-19T00:00:00Z" }], hasNext: !cursor, nextCursor: "pagina2" });
  });
  const catalogo = (await run(query, seller)).data.catalogoCarros;
  assert.equal(catalogo.avisoFotos, null);
  assert.deepEqual(catalogo.marcas[0].modelos[0].fotosPorCor.map(f => f.cor), ["preto", "azul"]);
  lista.mock.restore();
  const res = { status(n) { this.codigo = n; return this; }, json(d) { this.dados = d; } };
  await verificarOwner(req(seller), res, () => assert.fail());
  assert.equal(res.codigo, 403);
  let passou = false;
  await verificarOwner(req(owner), res, () => { passou = true; });
  assert.ok(passou);
  const mock = t.mock.method(global, "fetch", async (_, options) => new Response(options.method === "POST" ? null : body));
  const params = { modeloId: "2", cor: "azul" };
  const body = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
  await enviarFoto({params, body:Buffer.from("texto")},res);
  assert.equal(res.codigo,400);
  await enviarFoto({params:{...params,cor:"invalida"},body},res);
  assert.equal(mock.mock.callCount(),0);
  await enviarFoto({params,body},res);
  assert.equal(mock.mock.callCount(),2);
  const [url, options] = mock.mock.calls[0].arguments;
  assert.equal(url.pathname,"/storage/v1/object/neofrotabkt/carros/byd/dolphin_mini/azul.png");
  assert.equal(options.headers["x-upsert"], "true");
  assert.ok(res.dados.versao);
});
