"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lancamentosResolvers = void 0;
const prisma_1 = require("../../prisma");
const acessoFinanceiro_1 = require("../motorista/acessoFinanceiro");
exports.lancamentosResolvers = {
    Query: {
        lancamentos: async (_, args, { req }) => {
            await (0, acessoFinanceiro_1.exigirFinanceiro)(req);
            const { dataInicial, dataFinal, ...restFiltro } = args.filter || {};
            const dataHoraFilter = {};
            if (dataInicial) {
                dataHoraFilter.gte = new Date(dataInicial);
            }
            if (dataFinal) {
                const fimDoDia = new Date(dataFinal);
                fimDoDia.setUTCHours(23, 59, 59, 999);
                dataHoraFilter.lte = fimDoDia;
            }
            return await prisma_1.prisma.lancamentoMotorista.findMany({
                where: {
                    ...restFiltro,
                    ...(Object.keys(dataHoraFilter).length > 0 && {
                        dataHora: dataHoraFilter,
                    }),
                },
                include: {
                    motorista: true,
                    adminUsuario: true,
                    operadora: true,
                },
                orderBy: {
                    dataHora: "desc",
                },
            });
        },
    },
    Mutation: {
        criarLancamentoMotorista: async (_, { input }) => {
            return await prisma_1.prisma.lancamentoMotorista.create({
                data: {
                    ...input,
                    dataHora: new Date(input.dataHora),
                },
            });
        },
        editarLancamentoMotorista: async (_, args) => {
            return await prisma_1.prisma.lancamentoMotorista.update({
                where: { id: parseInt(args.id) },
                data: args,
            });
        },
        deletarLancamentoMotorista: async (_, args) => {
            return await prisma_1.prisma.lancamentoMotorista.delete({
                where: { id: parseInt(args.id) },
            });
        },
    },
};
