"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rotaValorResolvers = void 0;
const prisma_1 = require("../../prisma");
exports.rotaValorResolvers = {
    Query: {
        rotaValores: () => {
            return prisma_1.prisma.rotaValor.findMany();
        },
        rotaValorId: (_, args) => {
            return prisma_1.prisma.rotaValor.findUnique({
                where: {
                    id: Number(args.id),
                },
            });
        },
    },
    RotaValor: {
        rotaId: (parent) => {
            return prisma_1.prisma.rota.findUnique({
                where: { id: Number(parent.rotaId) },
            });
        },
        empresaClienteId: (parent) => {
            if (!parent.empresaClienteId)
                return null;
            return prisma_1.prisma.empresaCliente.findUnique({
                where: {
                    id: parent.empresaClienteId,
                },
            });
        },
        operadoraId: (parent) => {
            if (!parent.operadoraId)
                return null;
            return prisma_1.prisma.operadora.findUnique({
                where: {
                    id: parent.operadoraId,
                },
            });
        },
        valorPedagio: (parent) => {
            if (parent.valorPedagio === null)
                return null;
            return prisma_1.prisma.pedagio.findFirst({
                where: {
                    id: parent.valorPedagio,
                },
            });
        },
    },
    Mutation: {
        createRotaValor: (_, args) => prisma_1.prisma.rotaValor.create({ data: args.data }),
        updateRotaValor: (_, args) => prisma_1.prisma.rotaValor.update({
            where: { id: Number(args.id) },
            data: args.data,
        }),
        deleteRotaValor: (_, args) => prisma_1.prisma.rotaValor.delete({ where: { id: Number(args.id) } }),
    },
};
