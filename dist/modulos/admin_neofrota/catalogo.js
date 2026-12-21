"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enviarFoto = exports.verificarOwner = void 0;
exports.catalogoCarros = catalogoCarros;
exports.cadastrarMarca = cadastrarMarca;
exports.cadastrarModelo = cadastrarModelo;
const graphql_1 = require("graphql");
const node_zlib_1 = require("node:zlib");
const prisma_1 = require("../../prisma");
const auth_1 = require("./auth");
const cores = "branco preto cinza azul vermelho outro prata verde amarelo bege marrom laranja roxo rosa dourado vinho grafite".split(" ");
const slug = (s) => s.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/\s+/g, "_");
const valido = (s) => /^[a-z0-9][a-z0-9_.-]*$/.test(s);
function pasta(marca, modelo) {
    const a = slug(marca), b = slug(modelo);
    if (!valido(a) || !valido(b))
        return null;
    const caminho = a + "/" + b;
    if (caminho === "byd/dolphinmini")
        return "byd/dolphin_mini";
    if (caminho === "chevrolet/onixplus")
        return "chevrolet/onix_plus";
    if (caminho === "gelly/ex5_eletrico")
        return "geely/ex5_eletrico";
    return caminho;
}
function nomeCatalogo(valor) {
    const nome = valor.trim().replace(/\s+/g, " ");
    if (nome.length > 50 || !valido(slug(nome)))
        (0, auth_1.falha)("Use até 50 caracteres, começando com letra ou número. São aceitos espaços, ponto, hífen e sublinhado.");
    return nome;
}
function erroCadastro(err) {
    if (err.code === "P2002")
        (0, auth_1.falha)("Este nome já está cadastrado.");
    throw err;
}
class FalhaListagem extends Error {
}
async function listarCoresPorPasta() {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY: token } = process.env;
    if (!SUPABASE_URL || !URL.canParse(SUPABASE_URL) || new URL(SUPABASE_URL).protocol !== "https:")
        throw new FalhaListagem("Configure SUPABASE_URL com a URL HTTPS do Supabase na API.");
    if (!token?.trim())
        throw new FalhaListagem("Falta configurar SUPABASE_SERVICE_ROLE_KEY na API.");
    const url = new URL("/storage/v1/object/list-v2/neofrotabkt", SUPABASE_URL);
    const pastas = new Map();
    const signal = AbortSignal.timeout(12000);
    let cursor;
    do {
        const resposta = await fetch(url, {
            method: "POST", redirect: "error", signal,
            headers: { apikey: token, Authorization: "Bearer " + token, "Content-Type": "application/json" },
            body: JSON.stringify({ prefix: "carros/", delimiter: "", limit: 500, cursor }),
        });
        if (!resposta.ok) {
            const detalhe = [401, 403].includes(resposta.status)
                ? "Verifique a chave e as permissões do Storage na API."
                : "Verifique a URL e o acesso ao Storage pela API.";
            throw new FalhaListagem(`Listagem de fotos recusada (HTTP ${resposta.status}). ${detalhe}`);
        }
        const pagina = await resposta.json();
        if (!Array.isArray(pagina.objects) || typeof pagina.hasNext !== "boolean" ||
            (pagina.hasNext && (!pagina.nextCursor || pagina.nextCursor === cursor)))
            throw new FalhaListagem("O Storage retornou uma listagem incompleta das fotos.");
        for (const item of pagina.objects) {
            const partes = /^carros\/([^/]+\/[^/]+)\/([a-z0-9][a-z0-9_-]*)\.png$/.exec(item.name);
            if (!partes)
                continue;
            const [, caminho, cor] = partes;
            if (!pastas.has(caminho))
                pastas.set(caminho, new Map());
            pastas.get(caminho).set(cor, Date.parse(item.updated_at) || 0);
        }
        cursor = pagina.hasNext ? pagina.nextCursor : undefined;
    } while (cursor);
    return pastas;
}
async function catalogoCarros(_, args, ctx) {
    await (0, auth_1.exigirAdminNeofrota)(ctx);
    const marcas = await prisma_1.prisma.marca.findMany({
        orderBy: { nome: "asc" }, include: { modelo: { orderBy: { nome: "asc" } } },
    });
    let avisoFotos = null;
    const fotos = await listarCoresPorPasta().catch((err) => {
        const codigo = err?.cause?.code;
        avisoFotos = err instanceof FalhaListagem ? err.message :
            err instanceof Error && err.name === "TimeoutError"
                ? "A consulta ao Storage excedeu o tempo limite."
                : "A API não conseguiu consultar o Storage. Verifique a conexão com o CDN.";
        console.warn("[catalogoCarros]", avisoFotos, codigo ?? "");
        return null;
    });
    return { cores, avisoFotos, marcas: marcas.map(({ id, nome, modelo }) => ({
            id, nome, modelos: modelo.map(m => {
                const caminho = pasta(nome, m.nome);
                const disponiveis = fotos?.get(caminho ?? "") ?? new Map();
                const coresExistentes = [
                    ...cores.filter(c => disponiveis.has(c)),
                    ...Array.from(disponiveis.keys()).filter(c => !cores.includes(c)),
                ];
                const fotosPorCor = coresExistentes.map(cor => ({ cor, versao: disponiveis.get(cor) }));
                return { id: m.id, nome: m.nome, pasta: caminho, coresExistentes, fotosPorCor };
            }),
        })) };
}
async function cadastrarMarca(_, args, ctx) {
    await (0, auth_1.exigirAdminNeofrota)(ctx, true);
    const nome = nomeCatalogo(args.nome);
    return prisma_1.prisma.$transaction(async (tx) => {
        const marcas = await tx.marca.findMany({ select: { nome: true } });
        if (marcas.some(m => slug(m.nome) === slug(nome)))
            (0, auth_1.falha)("Marca já cadastrada.");
        return tx.marca.create({ data: { nome } });
    }, { isolationLevel: "Serializable" }).catch(erroCadastro);
}
async function cadastrarModelo(_, args, ctx) {
    await (0, auth_1.exigirAdminNeofrota)(ctx, true);
    const nome = nomeCatalogo(args.nome);
    const marcaId = Number(args.marcaId);
    if (!Number.isInteger(marcaId) || marcaId < 1 || marcaId > 2147483647)
        (0, auth_1.falha)("Marca inválida.");
    return prisma_1.prisma.$transaction(async (tx) => {
        const marca = await tx.marca.findUnique({ where: { id: marcaId } });
        if (!marca || !pasta(marca.nome, nome))
            (0, auth_1.falha)("Marca indisponível para cadastro.");
        const modelos = await tx.modelo.findMany({ select: { nome: true, marca: { select: { nome: true } } } });
        if (modelos.some(m => slug(m.nome) === slug(nome) || pasta(m.marca.nome, m.nome) === pasta(marca.nome, nome)))
            (0, auth_1.falha)("Já existe um modelo com esse nome ou pasta no catálogo.");
        return tx.modelo.create({ data: { nome, marcaId } });
    }, { isolationLevel: "Serializable" }).catch(erroCadastro);
}
const verificarOwner = async (req, res, next) => {
    try {
        await (0, auth_1.exigirAdminNeofrota)({ req }, true);
    }
    catch (err) {
        if (!(err instanceof graphql_1.GraphQLError))
            throw err;
        res.status(err.extensions.code === "UNAUTHENTICATED" ? 401 : 403).json({ erro: err.message });
        return;
    }
    next();
};
exports.verificarOwner = verificarOwner;
function pngValido(b) {
    if (!Buffer.isBuffer(b) || b.length < 57 || b.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a")
        return false;
    const largura = b.readUInt32BE(16), altura = b.readUInt32BE(20);
    if (!largura || !altura || largura > 4096 || altura > 4096)
        return false;
    let dados = false;
    for (let pos = 8; pos + 12 <= b.length;) {
        const tam = b.readUInt32BE(pos);
        const fim = pos + 8 + tam;
        if (fim + 4 > b.length || (0, node_zlib_1.crc32)(b.subarray(pos + 4, fim)) !== b.readUInt32BE(fim))
            return false;
        const tipo = b.toString("latin1", pos + 4, pos + 8);
        if (pos === 8 && (tipo !== "IHDR" || tam !== 13))
            return false;
        if (tipo === "IDAT" && tam > 0)
            dados = true;
        if (tipo === "IEND")
            return dados && tam === 0 && fim + 4 === b.length;
        pos = fim + 4;
    }
    return false;
}
const enviarFoto = async (req, res) => {
    const id = Number(req.params.modeloId);
    const cor = String(req.params.cor);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647 || !cores.includes(cor) || !pngValido(req.body)) {
        res.status(400).json({ erro: "Confira o modelo, a cor e o PNG (até 4096 × 4096)." });
        return;
    }
    const modelo = await prisma_1.prisma.modelo.findUnique({ where: { id }, include: { marca: true } });
    const destino = modelo && pasta(modelo.marca.nome, modelo.nome);
    if (!destino) {
        res.status(404).json({ erro: "Modelo sem pasta válida." });
        return;
    }
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY: token } = process.env;
    if (!token || !SUPABASE_URL || !URL.canParse(SUPABASE_URL) || new URL(SUPABASE_URL).protocol !== "https:") {
        res.status(503).json({ erro: "Configure o Supabase Storage no servidor da API." });
        return;
    }
    const objeto = "neofrotabkt/carros/" + destino + "/" + cor + ".png";
    const url = new URL("/storage/v1/object/" + objeto, SUPABASE_URL);
    const auth = { apikey: token, Authorization: "Bearer " + token };
    try {
        const resposta = await fetch(url, {
            method: "POST", redirect: "error", signal: AbortSignal.timeout(60000),
            headers: { ...auth, "Content-Type": "image/png", "x-upsert": "true", "Cache-Control": "no-cache" },
            body: req.body,
        });
        if (!resposta.ok)
            throw Error();
        const versao = Date.now();
        const leitura = new URL("/storage/v1/object/authenticated/" + objeto, SUPABASE_URL);
        leitura.searchParams.set("v", String(versao));
        const gravada = await fetch(leitura, {
            headers: auth, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20000),
        });
        if (!gravada.ok || !Buffer.from(await gravada.arrayBuffer()).equals(req.body)) {
            res.status(502).json({ erro: "O Storage recebeu o envio, mas não confirmou a nova imagem. Confira a foto antes de reenviar." });
            return;
        }
        res.json({ versao });
    }
    catch {
        res.status(502).json({ erro: "Não foi possível confirmar o envio ao Storage. Confira a foto antes de tentar novamente." });
    }
};
exports.enviarFoto = enviarFoto;
