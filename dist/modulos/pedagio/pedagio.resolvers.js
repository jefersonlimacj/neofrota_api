"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pedagioResolvers = void 0;
const prisma_1 = require("../../prisma");
exports.pedagioResolvers = {
    Query: {
        pedagios: () => {
            return prisma_1.prisma.pedagio.findMany();
        },
        pedagioOperadoraId: (_, args) => {
            return prisma_1.prisma.pedagio.findMany({
                where: {
                    operadoraId: args.id,
                },
            });
        },
        pedagioId: (_, args) => {
            return prisma_1.prisma.pedagio.findUnique({
                where: {
                    id: Number(args.id),
                },
            });
        },
    },
    Pedagio: {
        operadoraId: (parent) => {
            return prisma_1.prisma.operadora.findUnique({
                where: {
                    id: parent.operadoraId,
                },
            });
        },
    },
    Mutation: {
        createPedagio: (_, args) => {
            return prisma_1.prisma.pedagio.create({
                data: args.data,
            });
        },
    },
};
