"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.passageirosResolvers = void 0;
const prisma_1 = require("../../prisma");
exports.passageirosResolvers = {
    Query: {
        async passageiros() {
            return await prisma_1.prisma.passageiro.findMany();
        },
        async passageiro(_, args) {
            return await prisma_1.prisma.passageiro.findUnique({
                where: { id: parseInt(args.id, 10) },
            });
        },
        async passageirosByCentroCustoCliente(_, args) {
            return await prisma_1.prisma.passageiro.findMany({
                where: {
                    centroCustoClienteId: parseInt(args.centroCustoClienteId, 10),
                },
            });
        },
        async passageirosByEmpresaCliente(_, args) {
            return await prisma_1.prisma.passageiro.findMany({
                where: { empresaClienteId: parseInt(args.empresaClienteId, 10) },
                orderBy: { nome: "asc" },
            });
        },
    },
    Passageiro: {
        id: (parent) => {
            return String(parent.id);
        },
        centroCustoClienteId: async (parent) => {
            if (!parent.centroCustoClienteId)
                return null;
            return await prisma_1.prisma.centroCustoCliente.findUnique({
                where: { id: parent.centroCustoClienteId },
            });
        },
        empresaClienteId: async (parent) => {
            if (!parent.empresaClienteId)
                return null;
            return await prisma_1.prisma.empresaCliente.findUnique({
                where: { id: parent.empresaClienteId },
            });
        },
    },
    Mutation: {
        async createPassageiro(_, args) {
            return await prisma_1.prisma.passageiro.create({ data: args.input });
        },
        async updatePassageiro(_, args) {
            return await prisma_1.prisma.passageiro.update({
                where: { id: parseInt(args.id) },
                data: args.data,
            });
        },
        async deletePassageiro(_, args) {
            return await prisma_1.prisma.passageiro.delete({
                where: { id: parseInt(args.id, 10) },
            });
        },
    },
};
