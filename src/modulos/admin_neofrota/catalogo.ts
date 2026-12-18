import type { RequestHandler } from "express";
import { GraphQLError } from "graphql";
import { crc32 } from "node:zlib";
import { prisma } from "../../prisma";
import { Contexto, exigirAdminNeofrota, falha } from "./auth";

const cores = "branco preto cinza azul vermelho outro prata verde amarelo bege marrom laranja roxo rosa dourado vinho grafite".split(" ");
const slug = (s: string) => s.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/\s+/g, "_");
const valido = (s: string) => /^[a-z0-9][a-z0-9_.-]*$/.test(s);

function pasta(marca: string, modelo: string) {
  const a = slug(marca), b = slug(modelo);
  if (!valido(a) || !valido(b)) return null;
  const caminho = a + "/" + b;
  if (caminho === "byd/dolphinmini") return "byd/dolphin_mini";
  if (caminho === "chevrolet/onixplus") return "chevrolet/onix_plus";
  if (caminho === "gelly/ex5_eletrico") return "geely/ex5_eletrico";
  return caminho;
}

function nomeCatalogo(valor: string) {
  const nome = valor.trim().replace(/\s+/g, " ");
  if (nome.length > 50 || !valido(slug(nome)))
    falha("Use até 50 caracteres, começando com letra ou número. São aceitos espaços, ponto, hífen e sublinhado.");
  return nome;
}

function erroCadastro(err: unknown): never {
  if ((err as {code?: string}).code === "P2002") falha("Este nome já está cadastrado.");
  throw err;
}

export async function catalogoCarros(_: unknown, args: unknown, ctx: Contexto) {
  await exigirAdminNeofrota(ctx);
  const marcas = await prisma.marca.findMany({
    orderBy: { nome: "asc" }, include: { modelo: { orderBy: { nome: "asc" } } },
  });
  return { cores, marcas: marcas.map(({ id, nome, modelo }) => ({
    id, nome, modelos: modelo.map(m => ({ id: m.id, nome: m.nome, pasta: pasta(nome, m.nome) })),
  })) };
}

export async function cadastrarMarca(_: unknown, args: { nome: string }, ctx: Contexto) {
  await exigirAdminNeofrota(ctx, true);
  const nome = nomeCatalogo(args.nome);
  return prisma.$transaction(async tx => {
    const marcas = await tx.marca.findMany({ select: { nome: true } });
    if (marcas.some(m => slug(m.nome) === slug(nome))) falha("Marca já cadastrada.");
    return tx.marca.create({ data: { nome } });
  }, { isolationLevel: "Serializable" }).catch(erroCadastro);
}

export async function cadastrarModelo(_: unknown, args: { nome: string; marcaId: string }, ctx: Contexto) {
  await exigirAdminNeofrota(ctx, true);
  const nome = nomeCatalogo(args.nome);
  const marcaId = Number(args.marcaId);
  if (!Number.isInteger(marcaId) || marcaId < 1 || marcaId > 2147483647) falha("Marca inválida.");
  return prisma.$transaction(async tx => {
    const marca = await tx.marca.findUnique({ where: { id: marcaId } });
    if (!marca || !pasta(marca.nome, nome)) falha("Marca indisponível para cadastro.");
    const modelos = await tx.modelo.findMany({ select: { nome: true, marca: { select: { nome: true } } } });
    if (modelos.some(m => slug(m.nome) === slug(nome) || pasta(m.marca.nome, m.nome) === pasta(marca.nome, nome)))
      falha("Já existe um modelo com esse nome ou pasta no catálogo.");
    return tx.modelo.create({ data: { nome, marcaId } });
  }, { isolationLevel: "Serializable" }).catch(erroCadastro);
}

export const verificarOwner: RequestHandler = async (req, res, next) => {
  try {
    await exigirAdminNeofrota({ req }, true);
  } catch (err) {
    if (!(err instanceof GraphQLError)) throw err;
    res.status(err.extensions.code === "UNAUTHENTICATED" ? 401 : 403).json({ erro: err.message });
    return;
  }
  next();
};

function pngValido(b: Buffer) {
  if (!Buffer.isBuffer(b) || b.length < 57 || b.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") return false;
  const largura = b.readUInt32BE(16), altura = b.readUInt32BE(20);
  if (!largura || !altura || largura > 4096 || altura > 4096) return false;
  let dados = false;
  for (let pos = 8; pos + 12 <= b.length;) {
    const tam = b.readUInt32BE(pos);
    const fim = pos + 8 + tam;
    if (fim + 4 > b.length || crc32(b.subarray(pos + 4, fim)) !== b.readUInt32BE(fim)) return false;
    const tipo = b.toString("latin1", pos + 4, pos + 8);
    if (pos === 8 && (tipo !== "IHDR" || tam !== 13)) return false;
    if (tipo === "IDAT" && tam > 0) dados = true;
    if (tipo === "IEND") return dados && tam === 0 && fim + 4 === b.length;
    pos = fim + 4;
  }
  return false;
}

export const enviarFoto: RequestHandler = async (req, res) => {
  const id = Number(req.params.modeloId);
  const cor = String(req.params.cor);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647 || !cores.includes(cor) || !pngValido(req.body)) {
    res.status(400).json({ erro: "Confira o modelo, a cor e o PNG (até 4096 × 4096)." });
    return;
  }
  const modelo = await prisma.modelo.findUnique({ where: { id }, include: { marca: true } });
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
  const url = new URL("/storage/v1/object/neofrotabkt/carros/" + destino + "/" + cor + ".png", SUPABASE_URL);
  try {
    const resposta = await fetch(url, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(60000),
      headers: { apikey: token, Authorization: "Bearer " + token, "Content-Type": "image/png",
        "x-upsert": "true", "Cache-Control": "max-age=60" },
      body: req.body,
    });
    if (!resposta.ok) throw Error();
    res.json({ versao: Date.now() });
  } catch {
    res.status(502).json({ erro: "Não foi possível confirmar o envio ao Storage. Confira a foto antes de tentar novamente." });
  }
};

