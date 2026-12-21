"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CentroCustoResolvers = void 0;
const prisma_1 = require("../../prisma");
exports.CentroCustoResolvers = {
    Query: {
        centroCustoId: (parent, args) => prisma_1.prisma.centroCustoCliente.findUnique({
            where: { id: Number(args.id) },
        }),
        centroCustoEmpresaClienteId: (parent, args) => prisma_1.prisma.centroCustoCliente.findMany({
            where: { empresaClienteId: Number(args.id) },
            orderBy: { nome: "asc" }
        }),
    },
    CentroCusto: {
        id: (parent) => String(parent.id),
        empresaClienteId: (parent) => {
            if (!parent.empresaClienteId)
                return null;
            return prisma_1.prisma.empresaCliente.findUnique({
                where: { id: parent.empresaClienteId },
            });
        },
        operadoraId: (parent) => {
            if (!parent.operadoraId)
                return null;
            return prisma_1.prisma.operadora.findUnique({ where: { id: parent.operadoraId } });
        },
    },
    Mutation: {
        createCentroCusto: (_parent, args) => prisma_1.prisma.centroCustoCliente.create({ data: args.input }),
        updateCentroCusto: (_parent, args) => prisma_1.prisma.centroCustoCliente.update({
            where: { id: Number(args.id) },
            data: args.input,
        }),
        deleteCentroCusto: (_parent, args) => prisma_1.prisma.centroCustoCliente.delete({ where: { id: Number(args.id) } }),
    },
};
