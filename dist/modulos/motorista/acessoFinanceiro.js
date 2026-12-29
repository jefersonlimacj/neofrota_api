"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sessaoMotorista = sessaoMotorista;
exports.exigirMotorista = exigirMotorista;
exports.financeiroRestrito = financeiroRestrito;
exports.exigirFinanceiro = exigirFinanceiro;
const prisma_1 = require("../../prisma");
const admin_usuarios_resolvers_1 = require("../admin_usuario/admin_usuarios.resolvers");
const versaoApp_1 = require("./versaoApp");
async function consultar(req) {
    (0, versaoApp_1.validarVersaoMotorista)(req);
    const sessao = (0, admin_usuarios_resolvers_1.lerSessao)(req.headers.authorization);
    if (!sessao?.motoristaId || !sessao.operadoraId)
        return null;
    const conta = await prisma_1.prisma.motorista.findUnique({
        where: { id: BigInt(sessao.motoristaId) },
        select: {
            id: true, email: true, tipoMotorista: true, statusMotorista: true, operadoraId: true,
            operadora: { select: { statusOperadora: true } },
        },
    });
    if (!conta?.statusMotorista || !conta.email || conta.tipoMotorista === "Excluido" ||
        !conta.operadora?.statusOperadora || conta.operadoraId?.toString() !== sessao.operadoraId)
        return null;
    return {
        motoristaId: conta.id.toString(), operadoraId: String(sessao.operadoraId),
        email: conta.email, tipoMotorista: conta.tipoMotorista,
    };
}
// Compartilha a validação só entre os campos da mesma requisição GraphQL.
const sessoes = new WeakMap();
function sessaoMotorista(req) {
    let sessao = sessoes.get(req);
    if (!sessao) {
        sessao = consultar(req);
        sessoes.set(req, sessao);
    }
    return sessao;
}
async function exigirMotorista(req) {
    const conta = await sessaoMotorista(req);
    if (!conta)
        throw new Error("Entre novamente para acessar os vouchers.");
    return conta;
}
const restricoes = new WeakMap();
function financeiroRestrito(req) {
    let acesso = restricoes.get(req);
    if (!acesso) {
        const sessao = (0, admin_usuarios_resolvers_1.lerSessao)(req.headers.authorization);
        acesso = sessao?.motoristaId
            ? sessaoMotorista(req).then(conta => conta?.tipoMotorista !== "Agregado")
            : Promise.resolve(req.headers["x-neofrota-tela"] === "AppMotorista" ||
                (!!req.headers.authorization && !sessao));
        restricoes.set(req, acesso);
    }
    return acesso;
}
async function exigirFinanceiro(req) {
    if (await financeiroRestrito(req))
        throw new Error("Perfil sem acesso financeiro.");
}
