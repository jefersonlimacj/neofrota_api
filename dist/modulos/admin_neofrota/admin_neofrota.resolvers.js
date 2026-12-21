"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminNeofrotaResolvers = void 0;
const node_crypto_1 = require("node:crypto");
const prisma_1 = require("../../prisma");
const perfilOperadora_1 = require("./perfilOperadora");
const catalogo_1 = require("./catalogo");
const auth_1 = require("./auth");
const contas = prisma_1.prisma.adminNeofrota;
function numero(id) {
    if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647)
        (0, auth_1.falha)("ID inválido.");
    return Number(id);
}
function tratarErro(err) {
    const code = err?.code;
    if (code === "P2002")
        (0, auth_1.falha)("E-mail já cadastrado.");
    if (code === "P2025")
        (0, auth_1.falha)("Conta indisponível ou sessão alterada.");
    throw err;
}
exports.adminNeofrotaResolvers = {
    AdminNeofrota: {
        criadoEm: (admin) => admin.criadoEm.toISOString(),
    },
    Query: {
        catalogoCarros: catalogo_1.catalogoCarros,
        perfilOperadora: perfilOperadora_1.perfilOperadora,
        async resumoOperadoras(_, args, ctx) {
            await (0, auth_1.exigirAdminNeofrota)(ctx);
            const dados = await prisma_1.prisma.operadora.findMany({
                orderBy: { nome: "asc" },
                include: { _count: { select: { voucher: true, carro: true } } },
            });
            return dados.map(({ _count, ...operadora }) => ({
                operadora, vouchers: _count.voucher, carros: _count.carro,
            }));
        },
        async frotaPainel(_, args, ctx) {
            await (0, auth_1.exigirAdminNeofrota)(ctx);
            const grupos = await prisma_1.prisma.carro.groupBy({
                by: ["marca", "modelo", "cor"],
                where: { operadoraId: { not: null } },
                orderBy: [{ marca: "asc" }, { modelo: "asc" }, { cor: "asc" }],
                _count: { _all: true },
            });
            return grupos.map(({ _count, ...grupo }) => ({ ...grupo, quantidade: _count._all }));
        },
        meuAdminNeofrota: (_, args, ctx) => (0, auth_1.exigirAdminNeofrota)(ctx),
        async adminNeofrotas(_, args, ctx) {
            await (0, auth_1.exigirAdminNeofrota)(ctx, true);
            return contas.findMany({ select: auth_1.campos, orderBy: { nome: "asc" } });
        },
        async adminNeofrota(_, { id }, ctx) {
            await (0, auth_1.exigirAdminNeofrota)(ctx, true);
            return contas.findUnique({ where: { id: numero(id) }, select: auth_1.campos });
        },
    },
    Mutation: {
        cadastrarMarca: catalogo_1.cadastrarMarca,
        cadastrarModelo: catalogo_1.cadastrarModelo,
        salvarNotaOperadora: perfilOperadora_1.salvarNotaOperadora,
        async loginAdminNeofrota(_, { email, senha }) {
            const conta = await contas.findUnique({
                where: { email: email.trim().toLowerCase() },
                select: { id: true, senhaHash: true, ativo: true },
            });
            if (senha.length > 256 || !(await (0, auth_1.conferir)(senha, conta?.senhaHash)) || !conta?.ativo)
                (0, auth_1.falha)("E-mail ou senha inválidos.", "UNAUTHENTICATED");
            const token = (0, node_crypto_1.randomBytes)(32).toString("hex");
            const expira = new Date(Date.now() + 8 * 3600000);
            const adminNeofrota = await contas.update({
                where: { id: conta.id, ativo: true, senhaHash: conta.senhaHash },
                data: { sessao: (0, auth_1.resumo)(token), expira },
                select: auth_1.campos,
            }).catch(tratarErro);
            return { token, expira: expira.toISOString(), adminNeofrota };
        },
        async logoutAdminNeofrota(_, args, ctx) {
            const { id, sessao } = await (0, auth_1.exigirAdminNeofrota)(ctx);
            await contas.updateMany({ where: { id, sessao }, data: auth_1.encerrar });
            return true;
        },
        async createAdminNeofrota(_, { data }, ctx) {
            await (0, auth_1.exigirAdminNeofrota)(ctx, true);
            return contas.create({
                data: {
                    ...(0, auth_1.identidade)(data.nome, data.email),
                    senhaHash: await (0, auth_1.hashSenha)(data.senha),
                    perfil: "seller",
                },
                select: auth_1.campos,
            }).catch(tratarErro);
        },
        async updateAdminNeofrota(_, args, ctx) {
            await (0, auth_1.exigirAdminNeofrota)(ctx, true);
            const where = { id: numero(args.id), perfil: "seller" };
            const atual = await contas.findUnique({ where, select: auth_1.campos });
            if (!atual)
                (0, auth_1.falha)("Conta seller não encontrada.");
            const { nome, email, senha, ativo } = args.data;
            const dados = (0, auth_1.identidade)(nome ?? atual.nome, email ?? atual.email);
            return contas.update({
                where,
                data: {
                    nome: nome == null ? undefined : dados.nome,
                    email: email == null ? undefined : dados.email,
                    ativo: ativo ?? undefined,
                    senhaHash: senha == null ? undefined : await (0, auth_1.hashSenha)(senha),
                    ...(senha != null || email != null || ativo === false ? auth_1.encerrar : {}),
                },
                select: auth_1.campos,
            }).catch(tratarErro);
        },
        async alterarSenhaAdminNeofrota(_, args, ctx) {
            const { id, sessao } = await (0, auth_1.exigirAdminNeofrota)(ctx);
            const where = { id, sessao, ativo: true };
            const conta = await contas.findUnique({ where, select: { senhaHash: true } });
            if (!conta || !(await (0, auth_1.conferir)(args.senhaAtual, conta.senhaHash)))
                (0, auth_1.falha)("Senha atual incorreta.");
            await contas.update({
                where, data: { ...auth_1.encerrar, senhaHash: await (0, auth_1.hashSenha)(args.novaSenha) },
                select: { id: true },
            }).catch(tratarErro);
            return true;
        },
    },
};
