"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.operadoraResolvers = void 0;
const prisma_1 = require("../../prisma");
const auth_1 = require("../admin_neofrota/auth");
exports.operadoraResolvers = {
    Query: {
        operadoras() {
            return prisma_1.prisma.operadora.findMany();
            // return listOperadoras;
        },
        async operadoraId(_, args) {
            return prisma_1.prisma.operadora.findUnique({
                where: { id: parseInt(args.id, 10) },
            });
        },
    },
    Operadora: {
        id: (parent) => {
            return String(parent.id);
        },
        dataCriacao: (parent) => {
            return parent.dataCriacao
                ? new Date(parent.dataCriacao).toISOString()
                : null;
        },
    },
    Mutation: {
        async definirStatusOperadora(_, { id, ativa }, ctx) {
            await (0, auth_1.exigirAdminNeofrota)(ctx, true);
            if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n)
                (0, auth_1.falha)("ID de operadora inválido.");
            return prisma_1.prisma.operadora.update({
                where: { id: BigInt(id) },
                data: { statusOperadora: ativa },
            });
        },
        async createOperadora(_, args, ctx) {
            await (0, auth_1.exigirAdminNeofrota)(ctx);
            if (!args.data.nome?.trim())
                (0, auth_1.falha)("Informe o nome da operadora.");
            return prisma_1.prisma.operadora.create({ data: args.data });
        },
        async updateOperadora(_, args, ctx) {
            await (0, auth_1.exigirAdminNeofrota)(ctx);
            if ("nome" in args.data && !args.data.nome?.trim())
                (0, auth_1.falha)("Informe o nome da operadora.");
            return prisma_1.prisma.operadora.update({
                where: { id: parseInt(args.id, 10) },
                data: args.data,
            });
        },
        async deleteOperadora(_, args, ctx) {
            await (0, auth_1.exigirAdminNeofrota)(ctx, true);
            return prisma_1.prisma.operadora.delete({ where: { id: parseInt(args.id, 10) } });
        },
    },
};
