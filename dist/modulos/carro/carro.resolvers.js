"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.carroResolvers = void 0;
const prisma_1 = require("../../prisma");
const trocarCarroFuncionario_1 = require("./trocarCarroFuncionario");
exports.carroResolvers = {
    Query: {
        async carroId(_, { id }) {
            return prisma_1.prisma.carro.findUnique({ where: { id: parseInt(id) } });
        },
        async carros(_, { input }) {
            return prisma_1.prisma.carro.findMany({ where: input });
        },
        async marcas() {
            return prisma_1.prisma.marca.findMany();
        },
        async modelos(_, { marcaId }) {
            return prisma_1.prisma.modelo.findMany({ where: { marcaId: marcaId } });
        },
        async carrosAgregadoId(_, { id }) {
            return prisma_1.prisma.carro.findMany({ where: { agregadoId: id } });
        },
        async carroMotoristaId(_, { idMotorista }) {
            return prisma_1.prisma.carro.findMany({ where: { motoristaId: idMotorista } });
        },
    },
    Modelo: {
        marcaId: async (modelo) => prisma_1.prisma.marca.findUnique({ where: { id: modelo.marcaId } }),
    },
    Carro: {
        motoristaId: (carro) => {
            if (!carro.motoristaId)
                return null;
            return prisma_1.prisma.motorista.findUnique({ where: { id: carro.motoristaId } });
        },
        agregadoId: (carro) => {
            if (!carro.agregadoId)
                return null;
            return prisma_1.prisma.motorista.findUnique({ where: { id: carro.agregadoId } });
        },
    },
    Mutation: {
        trocarCarroFuncionario: trocarCarroFuncionario_1.trocarCarroFuncionario,
        async createCarro(_, { data }) {
            return prisma_1.prisma.carro.create({ data });
        },
        async updateCarro(_, { id, data }) {
            const motoristaId = data.motoristaId;
            if (motoristaId) {
                const carroAntigo = await prisma_1.prisma.carro.findFirst({
                    where: { motoristaId },
                });
                if (carroAntigo) {
                    await prisma_1.prisma.carro.update({
                        where: { id: carroAntigo.id },
                        data: { motoristaId: null },
                    });
                }
            }
            return prisma_1.prisma.carro.update({
                where: { id: parseInt(id) },
                data,
            });
        },
        async deleteCarro(_, { id }) {
            await prisma_1.prisma.carro.delete({ where: { id } });
            return true;
        },
    },
};
