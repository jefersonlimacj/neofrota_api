"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.unidadeEmpresaClienteResolvers = void 0;
const prisma_1 = require("../../prisma");
exports.unidadeEmpresaClienteResolvers = {
    Query: {
        unidadeEmpresaClientes() {
            return prisma_1.prisma.unidadeEmpresaCliente.findMany();
        },
        unidadeEmpresaClienteId(_, args) {
            {
                return prisma_1.prisma.unidadeEmpresaCliente.findUnique({
                    where: { id: parseInt(args.id) },
                });
            }
        },
        listaUnidadesEmpresaClienteId(_, args) {
            {
                return prisma_1.prisma.unidadeEmpresaCliente.findMany({
                    where: { empresaClienteId: parseInt(args.id) },
                    orderBy: { nome: "asc" },
                });
            }
        },
        async unidadeMatrizEmpresaCliente(_, args) {
            try {
                const listaUnidades = await prisma_1.prisma.unidadeEmpresaCliente.findMany({
                    where: { empresaClienteId: parseInt(args.empresaClienteId) },
                });
                if (!listaUnidades || listaUnidades.length === 0) {
                    return null;
                }
                const unidadeMatriz = listaUnidades.find((unidade) => unidade.matriz === true);
                if (!unidadeMatriz) {
                    return null;
                }
                return {
                    ...unidadeMatriz,
                    id: unidadeMatriz.id.toString(),
                };
            }
            catch (error) {
                console.error("🚨 Erro ao buscar ou processar as unidades:", error);
                return null;
            }
        },
    },
    UnidadeEmpresaCliente: {
        id(unidadeEmpresaCliente) {
            return parseInt(unidadeEmpresaCliente.id.toString());
        },
        empresaClienteId(unidadeEmpresaCliente) {
            if (!unidadeEmpresaCliente.empresaClienteId)
                return null;
            return prisma_1.prisma.empresaCliente.findUnique({
                where: { id: unidadeEmpresaCliente.empresaClienteId },
            });
        },
        operadoraId(unidadeEmpresaCliente) {
            if (!unidadeEmpresaCliente.operadoraId)
                return null;
            return prisma_1.prisma.operadora.findUnique({
                where: { id: unidadeEmpresaCliente.operadoraId },
            });
        },
    },
    Mutation: {
        async createUnidadeEmpresaCliente(_, { input }) {
            try {
                const { nome, cnpj, endRua, endNumero, endBairro, endCep, endCidade, endComplemento, endUf, empresaClienteId, operadoraId, } = input;
                // Validar campos obrigatórios
                if (!empresaClienteId || !operadoraId) {
                    throw new Error("empresaClienteId e operadoraId são obrigatórios");
                }
                return await prisma_1.prisma.unidadeEmpresaCliente.create({
                    data: {
                        nome: nome || "",
                        cnpj: cnpj || "",
                        endRua: endRua || "",
                        endNumero: endNumero || "",
                        endBairro: endBairro || "",
                        endCep: endCep || "",
                        endCidade: endCidade || "",
                        endComplemento: endComplemento || "",
                        endUf: endUf || "",
                        empresaClienteId: BigInt(empresaClienteId),
                        operadoraId: BigInt(operadoraId),
                        statusUnidadeCliente: true, // Valor padrão
                        matriz: false, // Valor padrão
                    },
                });
            }
            catch (error) {
                console.error("Erro ao criar unidade:", error);
                throw new Error("Falha ao criar unidade");
            }
        },
        updateUnidadeEmpresaCliente: (_parent, args) => {
            const { empresaClienteId, operadoraId, ...rest } = args.input;
            const data = { ...rest };
            if (empresaClienteId) {
                data.empresaClienteId = BigInt(empresaClienteId);
            }
            if (operadoraId) {
                data.operadoraId = BigInt(operadoraId);
            }
            return prisma_1.prisma.unidadeEmpresaCliente.update({
                where: { id: Number(args.id) },
                data,
            });
        },
        async definirUnidadeMatriz(_, { unidadeId }) {
            try {
                // 1. Primeiro, encontramos a unidade para saber a qual empresa ela pertence
                const unidade = await prisma_1.prisma.unidadeEmpresaCliente.findUnique({
                    where: { id: parseInt(unidadeId) },
                    select: { empresaClienteId: true }, // Trazemos apenas o ID da empresa para economizar memória
                });
                if (!unidade) {
                    throw new Error("Unidade não encontrada.");
                }
                // 2. Usamos o $transaction para executar duas operações de uma vez com segurança
                const [todasAtualizadas, unidadeMatriz] = await prisma_1.prisma.$transaction([
                    // Operação 1: Tira o status de matriz de TODAS as unidades desta empresa
                    prisma_1.prisma.unidadeEmpresaCliente.updateMany({
                        where: { empresaClienteId: unidade.empresaClienteId },
                        data: { matriz: false },
                    }),
                    // Operação 2: Coloca o status de matriz APENAS na unidade escolhida
                    prisma_1.prisma.unidadeEmpresaCliente.update({
                        where: { id: parseInt(unidadeId) },
                        data: { matriz: true },
                    }),
                ]);
                // Retornamos a unidade que acabou de virar matriz
                return unidadeMatriz;
            }
            catch (error) {
                console.error("Erro ao definir matriz:", error);
                throw new Error("Falha ao atualizar a unidade matriz.");
            }
        },
        deleteUnidadeEmpresaCliente: (_parent, args) => prisma_1.prisma.unidadeEmpresaCliente.delete({ where: { id: Number(args.id) } }),
    },
};
