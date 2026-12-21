"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.empresaClienteResolvers = void 0;
const prisma_1 = require("../../prisma");
exports.empresaClienteResolvers = {
    Query: {
        empresasClientes() {
            return prisma_1.prisma.empresaCliente.findMany();
        },
        empresaClienteId(_, args) {
            return prisma_1.prisma.empresaCliente.findUnique({
                where: { id: parseInt(args.id) },
            });
        },
        empresaClienteOper(_, { operadoraId }) {
            return prisma_1.prisma.empresaCliente.findMany({
                where: { operadoraId: parseInt(operadoraId) },
                orderBy: { nome: "asc" },
            });
        },
    },
    EmpresaCliente: {
        operadoraId(obj) {
            if (!obj.operadoraId)
                return null;
            return prisma_1.prisma.operadora.findUnique({
                where: { id: obj.operadoraId },
            });
        },
        id: (obj) => {
            return String(obj.id);
        },
    },
    Mutation: {
        async createEmpresaCliente(_, { data }) {
            const { nome, rSocial, cnpj, fotoLogoCliente, operadoraId } = data;
            const empresaCliente = await prisma_1.prisma.empresaCliente.create({
                data: {
                    nome,
                    rSocial,
                    cnpj,
                    fotoLogoCliente,
                    operadoraId: parseInt(operadoraId),
                },
            });
            return empresaCliente;
        },
        async updateEmpresaCliente(_, { id, data }) {
            const { nome, rSocial, cnpj, fotoLogoCliente, operadoraId, statusCliente, } = data;
            const empresaCliente = await prisma_1.prisma.empresaCliente.update({
                where: { id: parseInt(id) },
                data: {
                    nome,
                    rSocial,
                    cnpj,
                    fotoLogoCliente,
                    statusCliente,
                    operadoraId: parseInt(operadoraId),
                },
            });
            return empresaCliente;
        },
        async deleteEmpresaCliente(_, { id }) {
            const empresaCliente = await prisma_1.prisma.empresaCliente.delete({
                where: { id: parseInt(id) },
            });
            return empresaCliente;
        },
    },
};
