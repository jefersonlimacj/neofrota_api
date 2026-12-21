"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.modeloVoucherTurnoResolvers = void 0;
const prisma_1 = require("../../prisma");
exports.modeloVoucherTurnoResolvers = {
    ModeloVoucherTurno: {
        empresaClienteId: (parent) => String(parent.empresaClienteId),
        unidadeClienteId: (parent) => String(parent.unidadeClienteId),
    },
    ModeloVoucherTurnoPassageiro: {
        passageiroId: (parent) => String(parent.passageiroId),
    },
    Query: {
        obterModeloVoucherTurno: async (_, args) => {
            return await prisma_1.prisma.modeloVoucherTurno.findUnique({
                where: {
                    id: args.id,
                },
                include: {
                    empresaCliente: true,
                    unidadeCliente: true,
                    operadora: true,
                    adminUsuario: true,
                    pedagio: true,
                    passageirosTurno: {
                        include: {
                            passageiro: true,
                        },
                    },
                },
            });
        },
        listarModelosVoucherTurno: async (_, args) => {
            return await prisma_1.prisma.modeloVoucherTurno.findMany({
                where: {
                    nomeModelo: {
                        contains: args.filtro.nomeModelo,
                        mode: "insensitive",
                    },
                    ativo: args.filtro.ativo,
                    empresaClienteId: args.filtro.empresaClienteId,
                    unidadeClienteId: args.filtro.unidadeClienteId,
                    operadoraId: args.filtro.operadoraId,
                    origem: {
                        contains: args.filtro.origem,
                        mode: "insensitive",
                    },
                    destino: {
                        contains: args.filtro.destino,
                        mode: "insensitive",
                    },
                },
                include: {
                    empresaCliente: true,
                    unidadeCliente: true,
                    operadora: true,
                    adminUsuario: true,
                    pedagio: true,
                    passageirosTurno: true,
                },
            });
        },
    },
    Mutation: {
        criarModeloVoucherTurno: async (_, { dados }) => {
            // 1. SEPARAÇÃO: Tiramos 'passageirosIds' de dentro dos dados
            // O 'dadosBase' ficará com tudo (nome, origem, valores), MENOS o array de IDs
            const { passageirosIds, tributacao, ...dadosBase } = dados;
            return await prisma_1.prisma.modeloVoucherTurno.create({
                data: {
                    // 2. Despejamos os dados normais diretamente nas colunas
                    ...dadosBase,
                    tributacao: tributacao ?? null,
                    // Como o GraphQL manda os IDs como String e seu banco é BigInt,
                    // é uma boa prática garantir a conversão das chaves estrangeiras aqui:
                    empresaClienteId: BigInt(dadosBase.empresaClienteId),
                    unidadeClienteId: BigInt(dadosBase.unidadeClienteId),
                    operadoraId: BigInt(dadosBase.operadoraId),
                    adminUsuarioId: BigInt(dadosBase.adminUsuarioId),
                    // 3. RELACIONAMENTO: Lendo o array e criando os vínculos na tabela intermediária
                    passageirosTurno: passageirosIds && passageirosIds.length > 0
                        ? {
                            create: passageirosIds.map((id) => ({
                                passageiroId: BigInt(id), // Garante que o ID do passageiro seja BigInt
                            })),
                        }
                        : undefined,
                },
                include: {
                    passageirosTurno: true,
                },
            });
        },
        atualizarModeloVoucherTurno: async (_, args) => {
            const { id, dados } = args;
            const { empresaClienteId, unidadeClienteId, operadoraId, adminUsuarioId, valorPedagio, passageirosIds, ...restanteDados } = dados;
            return await prisma_1.prisma.modeloVoucherTurno.update({
                where: {
                    id: Number(id),
                },
                data: {
                    ...restanteDados,
                    empresaCliente: { connect: { id: BigInt(empresaClienteId) } },
                    unidadeCliente: { connect: { id: BigInt(unidadeClienteId) } },
                    operadora: { connect: { id: BigInt(operadoraId) } },
                    adminUsuario: { connect: { id: BigInt(adminUsuarioId) } },
                    pedagio: valorPedagio
                        ? { connect: { id: Number(valorPedagio) } }
                        : { disconnect: true },
                    passageirosTurno: {
                        deleteMany: {},
                        create: passageirosIds.map((pId) => ({
                            passageiro: { connect: { id: BigInt(pId) } },
                        })),
                    },
                },
                include: {
                    empresaCliente: true,
                    unidadeCliente: true,
                    passageirosTurno: {
                        include: { passageiro: true },
                    },
                },
            });
        },
        deletarModeloVoucherTurno: async (_, args) => {
            await prisma_1.prisma.modeloVoucherTurno.delete({
                where: {
                    id: args.id,
                },
            });
            return true;
        },
    },
};
