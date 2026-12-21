"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.relacaoAgrdFuncResolvers = void 0;
const prisma_1 = require("../../prisma");
exports.relacaoAgrdFuncResolvers = {
    Query: {
        relacaoAgrdFuncs() {
            return prisma_1.prisma.relacaoAgrdFunc.findMany();
        },
        listaFuncionariosAgregadoId: async (_, { id }) => await prisma_1.prisma.relacaoAgrdFunc.findMany({ where: { agregadoId: id } }),
        relacaoAgrdFuncId(_, { id }) {
            return prisma_1.prisma.relacaoAgrdFunc.findUnique({
                where: { funcionarioId: id },
            });
        },
    },
    RelacaoAgrdFunc: {
        id(relacaoAgrdFunc) {
            return String(relacaoAgrdFunc.id);
        },
        operadoraId(relacaoAgrdFunc) {
            if (!relacaoAgrdFunc.operadoraId)
                return null;
            return prisma_1.prisma.operadora.findUnique({
                where: { id: relacaoAgrdFunc.operadoraId },
            });
        },
        motoristaComoFuncionario: (relacaoAgrdFunc) => prisma_1.prisma.motorista.findUnique({
            where: { id: relacaoAgrdFunc.funcionarioId },
        }),
        motoristaComoAgregado: (relacaoAgrdFunc) => prisma_1.prisma.motorista.findUnique({
            where: { id: relacaoAgrdFunc.agregadoId },
        }),
    },
    Mutation: {
        createRelacaoAgrdFunc: async (_, { input }) => {
            const { agregadoId, funcionarioId, operadoraId } = input;
            return await prisma_1.prisma.relacaoAgrdFunc.create({
                data: {
                    agregadoId: Number(agregadoId),
                    funcionarioId: Number(funcionarioId),
                    operadoraId: Number(operadoraId),
                },
            });
        },
        updateRelacaoAgrdFunc: async (_, { id, input }) => await prisma_1.prisma.relacaoAgrdFunc.update({ where: { id }, data: input }),
        deleteRelacaoAgrdFunc: async (_, { id }) => await prisma_1.prisma.relacaoAgrdFunc.delete({ where: { id } }),
    },
};
