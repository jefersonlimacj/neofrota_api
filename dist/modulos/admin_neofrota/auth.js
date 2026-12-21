"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encerrar = exports.resumo = exports.campos = void 0;
exports.falha = falha;
exports.identidade = identidade;
exports.hashSenha = hashSenha;
exports.conferir = conferir;
exports.exigirAdminNeofrota = exigirAdminNeofrota;
const node_crypto_1 = require("node:crypto");
const node_util_1 = require("node:util");
const graphql_1 = require("graphql");
const prisma_1 = require("../../prisma");
exports.campos = {
    id: true, nome: true, email: true, perfil: true, ativo: true, criadoEm: true,
};
function falha(message, code = "BAD_USER_INPUT") {
    throw new graphql_1.GraphQLError(message, { extensions: { code } });
}
function identidade(nome, email) {
    nome = nome.trim();
    email = email.trim().toLowerCase();
    if (!nome || nome.length > 120)
        falha("Nome inválido.");
    if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        falha("E-mail inválido.");
    return { nome, email };
}
const derivar = (0, node_util_1.promisify)(node_crypto_1.scrypt);
async function hashSenha(senha) {
    if (senha.length < 12 || senha.length > 256)
        falha("Use uma senha de 12 a 256 caracteres.");
    const salt = (0, node_crypto_1.randomBytes)(16).toString("hex");
    const hash = await derivar(senha, salt, 64);
    return salt + ":" + hash.toString("hex");
}
async function conferir(senha, salvo = "") {
    const [salt, hash] = salvo.split(":");
    const atual = await derivar(senha, salt || "invalido", 64);
    return !!hash && /^[a-f0-9]{128}$/.test(hash) &&
        (0, node_crypto_1.timingSafeEqual)(atual, Buffer.from(hash, "hex"));
}
const resumo = (token) => (0, node_crypto_1.createHash)("sha256").update(token).digest("hex");
exports.resumo = resumo;
exports.encerrar = { sessao: null, expira: null };
async function exigirAdminNeofrota(ctx, somenteOwner = false) {
    const token = /^Bearer ([a-f0-9]{64})$/i.exec(ctx.req.headers.authorization || "")?.[1];
    const admin = token && await prisma_1.prisma.adminNeofrota.findUnique({
        where: { sessao: (0, exports.resumo)(token), ativo: true, expira: { gt: new Date() } },
        select: { ...exports.campos, sessao: true },
    });
    if (!admin)
        falha("Sessão administrativa inválida ou expirada.", "UNAUTHENTICATED");
    if (somenteOwner && admin.perfil !== "owner")
        falha("Acesso exclusivo do owner.", "FORBIDDEN");
    return { ...admin, sessao: (0, exports.resumo)(token) };
}
