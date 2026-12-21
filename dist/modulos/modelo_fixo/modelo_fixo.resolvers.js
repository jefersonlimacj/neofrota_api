"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.modeloVoucherFixoResolvers = void 0;
const prisma_1 = require("../../prisma");
const importarModelos_1 = require("./importarModelos");
exports.modeloVoucherFixoResolvers = {
    Query: {
        modelosVoucherFixo: async (_, args) => {
            return await prisma_1.prisma.modeloVoucherFixo.findMany({
                where: {
                    operadoraId: parseInt(args.operadoraId),
                },
                orderBy: {
                    nomeModelo: "asc",
                },
                include: {
                    empresaCliente: true,
                    unidadeCliente: true,
                    pedagio: true,
                    configuracoes: true,
                    passageirosFixos: true,
                },
            });
        },
        modeloVoucherFixo: async (_, args) => {
            return await prisma_1.prisma.modeloVoucherFixo.findUnique({
                where: {
                    id: args.id,
                },
                include: {
                    configuracoes: true,
                    passageirosFixos: true,
                    pedagio: true,
                    empresaCliente: true,
                    unidadeCliente: true,
                },
            });
        },
    },
    ModeloVoucherFixo: {
        id: (parent) => String(parent.id),
        empresaClienteId: (parent) => String(parent.empresaClienteId),
        unidadeClienteId: (parent) => String(parent.unidadeClienteId),
        empresaCliente: (parent) => {
            return prisma_1.prisma.empresaCliente.findUnique({
                where: { id: parent.empresaClienteId },
            });
        },
        unidadeCliente: (parent) => {
            return prisma_1.prisma.unidadeEmpresaCliente.findUnique({
                where: { id: parent.unidadeClienteId },
            });
        },
        pedagio: (parent) => {
            if (!parent.valorPedagio) {
                return null;
            }
            return prisma_1.prisma.pedagio.findUnique({
                where: { id: parent.valorPedagio },
            });
        },
        configuracoes: async (parent) => {
            return await prisma_1.prisma.modeloVoucherFixoConfig.findMany({
                where: { modeloFixoId: parent.id },
                include: {
                    motorista: true,
                    carro: true,
                },
            });
        },
        passageirosFixos: async (parent) => {
            return await prisma_1.prisma.modeloVoucherFixoPassageiro.findMany({
                where: { modeloFixoId: parent.id },
            });
        },
    },
    ModeloVoucherFixoPassageiro: {
        passageiroId: (parent) => String(parent.passageiroId),
        passageiro: async (parent) => {
            return await prisma_1.prisma.passageiro.findUnique({
                where: { id: parent.passageiroId },
            });
        },
    },
    Mutation: {
        importarModelos: importarModelos_1.importarModelos,
        createModeloVoucherFixo: async (_parent, { input }) => {
            const dataInput = {
                nomeModelo: input.nomeModelo,
                tributacao: input.tributacao ?? null,
                ativo: true,
                empresaClienteId: BigInt(input.empresaClienteId),
                unidadeClienteId: BigInt(input.unidadeClienteId),
                operadoraId: BigInt(input.operadoraId),
                adminUsuarioId: BigInt(input.adminUsuarioId),
                valorViagem: Number(input.valorViagem),
                valorViagemRepasse: Number(input.valorViagemRepasse),
                valorHoraParada: Number(input.valorHoraParada),
                valorHoraParadaRepasse: Number(input.valorHoraParadaRepasse),
                valorDeslocamento: Number(input.valorDeslocamento),
                valorDeslocamentoRepasse: Number(input.valorDeslocamentoRepasse),
                valorPedagio: input.valorPedagio ? Number(input.valorPedagio) : null,
                // 1. NESTED WRITE: Configurações
                configuracoes: {
                    create: input.configuracoes.map((config) => ({
                        tipo: config.tipo,
                        horario: config.horario,
                        domingo: config.domingo,
                        segunda: config.segunda,
                        terca: config.terca,
                        quarta: config.quarta,
                        quinta: config.quinta,
                        sexta: config.sexta,
                        sabado: config.sabado,
                        origem: config.origem,
                        destino: config.destino,
                        motoristaId: BigInt(config.motoristaId),
                        carroId: config.carroId,
                    })),
                },
                // 2. NESTED WRITE: Passageiros (ADICIONADO AQUI)
                passageirosFixos: {
                    create: input.passageirosFixos?.map((p) => ({
                        // O Prisma lida com a conexão do modeloFixoId automaticamente por estar no 'create'
                        passageiroId: BigInt(p.passageiroId),
                    })),
                },
            };
            // ... (seus blocos IF para valores opcionais de parada e pedágio)
            return await prisma_1.prisma.modeloVoucherFixo.create({
                data: dataInput,
                include: {
                    configuracoes: true,
                    passageirosFixos: true,
                    pedagio: true,
                },
            });
        },
        updateModeloVoucherFixo: async (_parent, args) => {
            const { input } = args;
            const { configuracoes, passageirosFixos, ...rest } = input;
            const updateData = {
                ...rest,
            };
            if (rest.empresaClienteId)
                updateData.empresaClienteId = BigInt(rest.empresaClienteId);
            if (rest.unidadeClienteId)
                updateData.unidadeClienteId = BigInt(rest.unidadeClienteId);
            if (rest.operadoraId)
                updateData.operadoraId = BigInt(rest.operadoraId);
            if (rest.adminUsuarioId)
                updateData.adminUsuarioId = BigInt(rest.adminUsuarioId);
            if (configuracoes) {
                updateData.configuracoes = {
                    deleteMany: {},
                    create: configuracoes.map((config) => ({
                        tipo: config.tipo,
                        horario: config.horario,
                        domingo: config.domingo,
                        segunda: config.segunda,
                        terca: config.terca,
                        quarta: config.quarta,
                        quinta: config.quinta,
                        sexta: config.sexta,
                        sabado: config.sabado,
                        origem: config.origem,
                        destino: config.destino,
                        motoristaId: BigInt(config.motoristaId),
                        carroId: config.carroId,
                    })),
                };
            }
            if (passageirosFixos) {
                updateData.passageirosFixos = {
                    deleteMany: {},
                    create: passageirosFixos.map((p) => ({
                        passageiroId: BigInt(p.passageiroId),
                    })),
                };
            }
            return await prisma_1.prisma.modeloVoucherFixo.update({
                where: { id: Number(args.id) },
                data: updateData,
            });
        },
    },
};
