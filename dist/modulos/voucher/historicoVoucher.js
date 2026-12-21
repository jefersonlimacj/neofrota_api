"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.identificarAutor = identificarAutor;
exports.registrarOrigem = registrarOrigem;
exports.prepararEdicao = prepararEdicao;
exports.historicoVoucher = historicoVoucher;
const prisma_1 = require("../../prisma");
const admin_usuarios_resolvers_1 = require("../admin_usuario/admin_usuarios.resolvers");
const entrar = "Entre novamente para acessar os vouchers.";
async function identificarAutor(tx, req) {
    const sessao = (0, admin_usuarios_resolvers_1.lerSessao)(req.headers.authorization);
    if (!sessao)
        throw new Error(entrar);
    if (sessao.adminUsuarioId) {
        const conta = await tx.adminUsuario.findUnique({
            where: { id: BigInt(sessao.adminUsuarioId) },
            select: { nome: true, id: true, statusAdminOperadora: true, operadoraId: true,
                operadora: { select: { statusOperadora: true } } },
        });
        if (conta?.operadoraId && conta.statusAdminOperadora !== false && conta.operadora?.statusOperadora !== false)
            return { perfil: "Operador", id: conta.id, nome: conta.nome, operadoraId: conta.operadoraId };
    }
    else if (sessao.motoristaId) {
        const conta = await tx.motorista.findUnique({
            where: { id: BigInt(sessao.motoristaId) },
            select: { nome: true, id: true, statusMotorista: true, operadoraId: true, tipoMotorista: true },
        });
        if (conta?.operadoraId && conta.statusMotorista !== false && conta.tipoMotorista !== "Excluido")
            return { perfil: "Motorista", id: conta.id, nome: conta.nome, operadoraId: conta.operadoraId };
    }
    else if (sessao.solicitanteId) {
        const conta = await tx.solicitante.findUnique({
            where: { id: BigInt(sessao.solicitanteId) },
            select: { nome: true, id: true, statusSolicitante: true, empresaClienteId: true,
                empresaCliente: { select: { operadoraId: true } } },
        });
        if (conta?.statusSolicitante && conta.empresaCliente.operadoraId)
            return { perfil: "Solicitante", id: conta.id, nome: conta.nome,
                empresaClienteId: conta.empresaClienteId, operadoraId: conta.empresaCliente.operadoraId };
    }
    throw new Error(entrar);
}
async function registrarOrigem(tx, origem, req, autor, tela = req?.headers["x-neofrota-tela"]) {
    const contexto = JSON.stringify({
        origem, perfil: autor?.perfil ?? (req ? "Desconhecido" : "Sistema"),
        autorId: autor?.id.toString(), autorNome: autor?.nome,
        tela: typeof tela === "string" && ["Relatorios", "Edicao", "PortalCliente", "AppMotorista", "AppOperadora", "Web"].includes(tela)
            ? tela : undefined,
        ip: req?.ip,
    });
    // true limita o contexto à transação, inclusive ao reutilizar conexões do pool.
    await tx.$queryRaw `SELECT set_config('neofrota.auditoria', ${contexto}, true)`;
}
async function prepararEdicao(tx, req, id, excluir = false) {
    const autor = await identificarAutor(tx, req);
    const where = { id, operadoraId: autor.operadoraId, empresaClienteId: autor.empresaClienteId,
        motoristaId: autor.perfil === "Motorista" ? autor.id : undefined };
    if ((excluir && autor.perfil !== "Operador") || !await tx.voucher.count({ where }))
        throw new Error("Voucher indisponível para este usuário.");
    await registrarOrigem(tx, excluir ? "Exclusão" : "Edição individual", req, autor);
    return autor;
}
async function historicoVoucher(_, args, { req }) {
    const id = (0, admin_usuarios_resolvers_1.obterAdminId)(req.headers.authorization, entrar);
    const admin = await prisma_1.prisma.adminUsuario.findUnique({
        where: { id }, select: { operadoraId: true, statusAdminOperadora: true, funcao: true,
            operadora: { select: { statusOperadora: true } } },
    });
    if (!admin?.operadoraId || admin.statusAdminOperadora === false || admin.operadora?.statusOperadora === false)
        throw new Error(entrar);
    const eventos = await prisma_1.prisma.historicoVoucher.findMany({
        where: { voucherId: args.voucherId, operadoraId: admin.operadoraId,
            id: args.antes ? { lt: BigInt(args.antes) } : undefined },
        orderBy: { id: "desc" }, take: 50,
    });
    return eventos.map(e => ({
        ...e, id: String(e.id), instante: e.instante.toISOString(), autorId: e.autorId?.toString(),
        passageiroId: e.passageiroId?.toString(), ip: admin.funcao === "Master" ? e.ip : null,
        alteracoes: Object.entries(e.alteracoes).map(([campo, valores]) => ({ campo, ...valores })),
    }));
}
