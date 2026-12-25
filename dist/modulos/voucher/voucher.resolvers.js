"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.voucherResolvers = void 0;
const historicoVoucher_1 = require("./historicoVoucher");
const editarVouchersEmMassa_1 = require("./editarVouchersEmMassa");
const conclusaoMotorista_1 = require("./conclusaoMotorista");
const admin_usuarios_resolvers_1 = require("../admin_usuario/admin_usuarios.resolvers");
const acessoFinanceiro_1 = require("../motorista/acessoFinanceiro");
const prisma_1 = require("../../prisma");
const motoristaOperacional_1 = require("../motorista/motoristaOperacional");
const valorVisivel = async (parent, _, { req }, info) => (await (0, acessoFinanceiro_1.financeiroRestrito)(req)) ? null : parent[info.fieldName];
exports.voucherResolvers = {
    Query: {
        historicoVoucher: historicoVoucher_1.historicoVoucher,
        voucher: async (_, { id }) => {
            const v = await prisma_1.prisma.voucher.findUnique({
                where: { id: parseInt(id) },
                include: {
                    empresaCliente: true,
                    unidadeCliente: true,
                    motorista: true,
                    carro: true,
                    adminUsuario: true,
                    solicitante: true,
                    validador: true,
                    operadora: true,
                    modeloFixo: true,
                    modeloTurno: true,
                    rota: true,
                    passageiros: {
                        include: {
                            passageiro: true,
                            voucher: true,
                        },
                    },
                },
            });
            return v;
        },
        vouchers: async (_, { operadoraId, filter, limit, offset }) => {
            try {
                const where = {};
                if (operadoraId)
                    where.operadoraId = operadoraId;
                if (filter?.status)
                    where.status = filter.status;
                if (filter?.natureza)
                    where.natureza = filter.natureza;
                if (filter?.motoristaId)
                    where.motoristaId = BigInt(filter.motoristaId);
                return await prisma_1.prisma.voucher.findMany({
                    where,
                    take: limit,
                    skip: offset,
                    include: {
                        empresaCliente: true,
                        unidadeCliente: true,
                        motorista: true,
                        carro: true,
                        adminUsuario: true,
                        solicitante: true,
                        validador: true,
                        operadora: true,
                        modeloFixo: true,
                        modeloTurno: true,
                        rota: true,
                        passageiros: {
                            include: {
                                passageiro: true,
                                voucher: true,
                            },
                        },
                    },
                    orderBy: { dataHoraProgramado: "asc" },
                });
            }
            catch (error) {
                console.error(error);
                throw error;
            }
        },
        vouchersIds: async (_, { ids, operadoraId }) => {
            if (!operadoraId) {
                throw new Error("ID da operadora não foi enviado para a consulta de vouchers.");
            }
            if (!ids || ids.length === 0) {
                return [];
            }
            const idsNumericos = ids
                .map((id) => Number(id))
                .filter((num) => !isNaN(num));
            // 2. Converte para BigInt com segurança
            const operadoraIdBigInt = BigInt(operadoraId);
            const vouchers = await prisma_1.prisma.voucher.findMany({
                where: {
                    id: { in: idsNumericos },
                    operadoraId: operadoraIdBigInt,
                },
                include: {
                    empresaCliente: true,
                    unidadeCliente: true,
                    motorista: true,
                    carro: true,
                    adminUsuario: true,
                    solicitante: true,
                    validador: true,
                    operadora: true,
                    modeloFixo: true,
                    modeloTurno: true,
                    rota: true,
                    passageiros: {
                        include: {
                            passageiro: true,
                            voucher: true,
                        },
                    },
                },
            });
            return vouchers;
        },
        vouchersFiltrados: async (_, { filtro }, { req }) => {
            await (0, acessoFinanceiro_1.exigirFinanceiro)(req);
            const { operadoraId, dataInicio, dataFim, empresaClienteId, unidadeClienteId, motoristaId, solicitanteId, validadorId, modeloFixoId, modeloTurnoId, rotaId, adminUsuarioId, tipoCorrida, natureza, status, validacaoCliente } = filtro;
            let filtroData = undefined;
            if (dataInicio || dataFim) {
                filtroData = {};
                if (dataInicio) {
                    // Início do dia
                    filtroData.gte = new Date(`${dataInicio}T00:00:00.000Z`);
                }
                if (dataFim) {
                    // Para o 'Até', adicionamos 1 dia para pegar até as 23:59:59 do dia selecionado
                    const end = new Date(`${dataFim}T00:00:00.000Z`);
                    end.setUTCDate(end.getUTCDate() + 1);
                    filtroData.lt = end;
                }
            }
            return await prisma_1.prisma.voucher.findMany({
                where: {
                    operadoraId: operadoraId, // Obrigatório
                    dataHoraProgramado: filtroData, // Aplica o range de data se existir
                    // O Prisma ignora campos undefined dinamicamente!
                    empresaClienteId: empresaClienteId || undefined,
                    unidadeClienteId: unidadeClienteId || undefined,
                    motoristaId: motoristaId || undefined,
                    solicitanteId: solicitanteId || undefined,
                    validadorId: validadorId || undefined,
                    adminUsuarioId: adminUsuarioId || undefined,
                    tipoCorrida: tipoCorrida || undefined,
                    natureza: natureza || undefined,
                    status: status || undefined,
                    validacaoCliente: validacaoCliente ?? undefined,
                    modeloFixoId: modeloFixoId ? Number(modeloFixoId) : undefined,
                    modeloTurnoId: modeloTurnoId ? Number(modeloTurnoId) : undefined,
                    rotaId: rotaId ? Number(rotaId) : undefined,
                },
                orderBy: { dataHoraProgramado: "desc" }, // Mais recentes primeiro
                include: {
                    empresaCliente: true,
                    unidadeCliente: true,
                    motorista: true,
                    carro: true,
                    adminUsuario: true,
                    solicitante: true,
                    validador: true,
                    operadora: true,
                    modeloFixo: {
                        include: {
                            configuracoes: {
                                include: {
                                    modelo: true,
                                },
                            },
                        },
                    },
                    modeloTurno: true,
                    rota: true,
                    passageiros: {
                        include: {
                            passageiro: true,
                            voucher: true,
                        },
                    },
                },
            });
        },
        voucherOperadoraData: async (_, args) => {
            function formatarDiaSelecionado(dayYYYYMMDD) {
                const start = new Date(`${dayYYYYMMDD}T00:00:00.000Z`);
                const end = new Date(start);
                end.setUTCDate(end.getUTCDate() + 1);
                return { start, end };
            }
            const { start, end } = formatarDiaSelecionado(args.diaSelecionado);
            return await prisma_1.prisma.voucher.findMany({
                where: {
                    AND: [
                        { operadoraId: args.operadoraId },
                        { dataHoraProgramado: { gte: start, lt: end } },
                    ],
                },
                orderBy: { dataHoraProgramado: "asc" },
                include: {
                    empresaCliente: true,
                    unidadeCliente: true,
                    motorista: true,
                    carro: true,
                    adminUsuario: true,
                    solicitante: true,
                    operadora: true,
                    validador: true,
                    modeloFixo: true,
                    modeloTurno: true,
                    rota: true,
                    passageiros: {
                        include: {
                            passageiro: true,
                            voucher: true,
                        },
                    },
                },
            });
        },
        vouchersMotoristaData: async (_, args, { req }) => {
            const sessao = await (0, acessoFinanceiro_1.exigirMotorista)(req);
            if (sessao.motoristaId !== String(args.motoristaId))
                throw new Error("Viagem indisponível.");
            function formatarDiaSelecionado(dayYYYYMMDD) {
                const start = new Date(`${dayYYYYMMDD}T00:00:00.000Z`);
                const end = new Date(start);
                end.setUTCDate(end.getUTCDate() + 1);
                return { start, end };
            }
            const { start, end } = formatarDiaSelecionado(args.diaSelecionado);
            return await prisma_1.prisma.voucher.findMany({
                where: {
                    AND: [
                        { motoristaId: BigInt(sessao.motoristaId), operadoraId: BigInt(sessao.operadoraId) },
                        { dataHoraProgramado: { gte: start, lt: end } },
                    ],
                },
                include: {
                    empresaCliente: true,
                    unidadeCliente: true,
                    motorista: true,
                    carro: true,
                    adminUsuario: true,
                    solicitante: true,
                    validador: true,
                    operadora: true,
                    modeloFixo: true,
                    modeloTurno: true,
                    rota: true,
                    passageiros: {
                        include: {
                            passageiro: true,
                            voucher: true,
                        },
                    },
                },
            });
        },
        vouchersPorMotorista: async (_, { motoristaId }) => {
            try {
                return await prisma_1.prisma.voucher.findMany({
                    where: { motoristaId: BigInt(motoristaId) },
                    include: {
                        empresaCliente: true,
                        unidadeCliente: true,
                        motorista: true,
                        carro: true,
                        adminUsuario: true,
                        solicitante: true,
                        validador: true,
                        operadora: true,
                        modeloFixo: true,
                        modeloTurno: true,
                        rota: true,
                        passageiros: {
                            include: {
                                passageiro: true,
                                voucher: true,
                            },
                        },
                    },
                });
            }
            catch (error) {
                console.error(error);
                throw error;
            }
        },
        voucherPassageiro: async (_, { id }) => {
            try {
                return await prisma_1.prisma.voucherPassageiro.findUnique({
                    where: { id: parseInt(id) },
                    include: {
                        voucher: true,
                        passageiro: true,
                    },
                });
            }
            catch (error) {
                throw error;
            }
        },
        voucherPassageiros: async (_) => {
            try {
                return await prisma_1.prisma.voucherPassageiro.findMany({
                    include: {
                        voucher: true,
                        passageiro: true,
                    },
                });
            }
            catch (error) {
                console.error(error);
                throw error;
            }
        },
    },
    Voucher: {
        valorViagem: valorVisivel,
        valorViagemRepasse: valorVisivel,
        valorDeslocamento: valorVisivel,
        valorDeslocamentoRepasse: valorVisivel,
        valorHoraParada: valorVisivel,
        valorHoraParadaRepasse: valorVisivel,
        valorPedagio: valorVisivel,
        valorEstacionamento: valorVisivel,
        id: (parent) => String(parent.id),
        empresaClienteId: (parent) => String(parent.empresaClienteId),
        unidadeClienteId: (parent) => String(parent.unidadeClienteId),
        passageiros: async (parent) => {
            return await prisma_1.prisma.voucherPassageiro.findMany({
                where: { voucherId: parent.id },
                include: {
                    passageiro: true,
                },
            });
        },
    },
    VoucherPassageiro: {
        rateio: valorVisivel,
        id: (parent) => String(parent.id),
        voucherId: async (parent) => {
            return await prisma_1.prisma.voucher.findUnique({
                where: { id: parent.voucherId },
            });
        },
        passageiroId: async (parent) => {
            return await prisma_1.prisma.passageiro.findUnique({
                where: { id: parent.passageiroId },
            });
        },
    },
    Mutation: {
        concluirVoucherMotorista: async (_, { input }, { req }) => {
            const sessao = await (0, acessoFinanceiro_1.exigirMotorista)(req);
            return prisma_1.prisma.$transaction(tx => (0, conclusaoMotorista_1.concluirPeloMotorista)(tx, req, input, BigInt(sessao.motoristaId), BigInt(sessao.operadoraId)));
        },
        criarVoucher: async (_, { input }, { req }) => {
            const { passageiros, ...voucherData } = input;
            const motoristaId = BigInt(voucherData.motoristaId);
            await (0, motoristaOperacional_1.validarMotoristasDisponiveis)([motoristaId]);
            try {
                return await prisma_1.prisma.$transaction(async (tx) => {
                    const autor = req.headers.authorization ? await (0, historicoVoucher_1.identificarAutor)(tx, req) : undefined;
                    if (autor && autor.operadoraId !== BigInt(voucherData.operadoraId))
                        throw new Error("Operadora inválida.");
                    await (0, historicoVoucher_1.registrarOrigem)(tx, "Criação individual", req, autor);
                    return await tx.voucher.create({
                        data: {
                            ...voucherData,
                            empresaClienteId: BigInt(voucherData.empresaClienteId),
                            unidadeClienteId: BigInt(voucherData.unidadeClienteId),
                            motoristaId,
                            solicitanteId: BigInt(voucherData.solicitanteId),
                            adminUsuarioId: BigInt(voucherData.adminUsuarioId),
                            operadoraId: BigInt(voucherData.operadoraId),
                            carroId: parseInt(voucherData.carroId),
                            modeloFixoId: voucherData.modeloFixoId
                                ? parseInt(voucherData.modeloFixoId)
                                : undefined,
                            modeloTurnoId: voucherData.modeloTurnoId
                                ? parseInt(voucherData.modeloTurnoId)
                                : undefined,
                            rotaId: voucherData.rotaId
                                ? parseInt(voucherData.rotaId)
                                : undefined,
                            passageiros: {
                                create: passageiros.map((p) => ({
                                    passageiroId: BigInt(p.passageiroId),
                                    horarioEmbarqueReal: p.horarioEmbarqueReal,
                                    rateio: p.rateio ? parseFloat(p.rateio) : undefined,
                                    statusPresenca: p.statusPresenca || "Agendado",
                                })),
                            },
                        },
                        include: {
                            empresaCliente: true,
                            unidadeCliente: true,
                            motorista: true,
                            carro: true,
                            adminUsuario: true,
                            solicitante: true,
                            operadora: true,
                            modeloFixo: true,
                            modeloTurno: true,
                            rota: true,
                            passageiros: true,
                        },
                    });
                });
            }
            catch (error) {
                console.error(error);
            }
        },
        gerarVouchersEmMassa: async (_, { inputs }, { req }) => {
            // 1. Preparamos os dados dos vouchers para o createMany
            // Nota: createMany exige que os campos IDs sejam passados como escalares (BigInt/Int)
            const vouchersData = inputs.map((v) => ({
                origem: v.origem,
                destino: v.destino,
                dataHoraProgramado: new Date(v.dataHoraProgramado),
                natureza: v.natureza,
                tipoCorrida: v.tipoCorrida,
                status: v.status || "Aberto",
                valorViagem: v.valorViagem,
                valorViagemRepasse: v.valorViagemRepasse,
                // ... repita para os outros campos decimais
                // IDs como campos escalares
                adminUsuarioId: BigInt(v.adminUsuarioId),
                empresaClienteId: BigInt(v.empresaClienteId),
                unidadeClienteId: BigInt(v.unidadeClienteId),
                operadoraId: BigInt(v.operadoraId),
                motoristaId: BigInt(v.motoristaId),
                carroId: Number(v.carroId),
                solicitanteId: BigInt(v.solicitanteId || v.adminUsuarioId),
                modeloTurnoId: v.modeloTurnoId ? Number(v.modeloTurnoId) : null,
            }));
            return await prisma_1.prisma.$transaction(async (tx) => {
                const autor = req.headers.authorization ? await (0, historicoVoucher_1.identificarAutor)(tx, req) : undefined;
                if (autor && vouchersData.some((v) => v.operadoraId !== autor.operadoraId))
                    throw new Error("Operadora inválida.");
                await (0, historicoVoucher_1.registrarOrigem)(tx, "Criação em massa", req, autor);
                await (0, motoristaOperacional_1.validarMotoristasDisponiveis)(vouchersData.map((voucher) => voucher.motoristaId), tx);
                const vouchersCriados = [];
                for (const data of vouchersData) {
                    const v = await tx.voucher.create({
                        data: {
                            ...data,
                            passageiros: {
                                create: inputs[vouchersCriados.length].passageiros.map((p) => ({
                                    passageiroId: BigInt(p.passageiroId),
                                })),
                            },
                        },
                    });
                    vouchersCriados.push(v);
                }
                return vouchersCriados;
            }, {
                timeout: 60000,
            });
        },
        editarVoucher: async (_, { input }, { req }) => {
            // Clientes antigos ainda enviam os dados de criação. A edição só registra o autor no histórico.
            const { id, passageiros, adminUsuarioId: _criador, dataHoraCriacao: _criacao, ...updateData } = input;
            const voucherId = Number(id);
            if ((0, admin_usuarios_resolvers_1.lerSessao)(req.headers.authorization)?.motoristaId) {
                throw new Error("Use a conclusão de viagem do aplicativo atualizado.");
            }
            return prisma_1.prisma.$transaction(async (tx) => {
                await (0, historicoVoucher_1.prepararEdicao)(tx, req, voucherId);
                // 1. Sincroniza passageiros PRIMEIRO (se foi enviado no payload)
                if (passageiros !== undefined) {
                    // Filtra os IDs dos vínculos que continuam no voucher
                    const idsExistentesParaManter = passageiros
                        .filter((p) => p.id) // Pega só quem enviou id da tabela VoucherPassageiro
                        .map((p) => parseInt(p.id));
                    // Deleta todos os vínculos antigos deste voucher que NÃO estão na nova lista
                    await tx.voucherPassageiro.deleteMany({
                        where: {
                            voucherId: voucherId,
                            id: { notIn: idsExistentesParaManter },
                        },
                    });
                    // Atualiza os que ficaram ou cria os novos
                    for (const p of passageiros) {
                        if (p.id) {
                            // Já existia: Atualiza os dados
                            await tx.voucherPassageiro.update({
                                where: { id: parseInt(p.id), voucherId },
                                data: {
                                    horarioEmbarqueReal: p.horarioEmbarqueReal,
                                    rateio: p.rateio ? parseFloat(p.rateio) : undefined,
                                    statusPresenca: p.statusPresenca,
                                },
                            });
                        }
                        else {
                            // Novo: Cria o vínculo no banco
                            await tx.voucherPassageiro.create({
                                data: {
                                    voucherId: voucherId,
                                    passageiroId: parseInt(p.passageiroId),
                                    horarioEmbarqueReal: p.horarioEmbarqueReal,
                                    rateio: p.rateio ? parseFloat(p.rateio) : undefined,
                                    statusPresenca: p.statusPresenca || "Agendado",
                                },
                            });
                        }
                    }
                }
                // 2. Atualiza o Voucher principal
                await tx.voucher.update({
                    where: { id: voucherId },
                    data: {
                        ...updateData,
                        empresaClienteId: updateData.empresaClienteId
                            ? BigInt(updateData.empresaClienteId)
                            : undefined,
                        unidadeClienteId: updateData.unidadeClienteId
                            ? BigInt(updateData.unidadeClienteId)
                            : undefined,
                        motoristaId: updateData.motoristaId
                            ? BigInt(updateData.motoristaId)
                            : undefined,
                        solicitanteId: updateData.solicitanteId
                            ? BigInt(updateData.solicitanteId)
                            : undefined,
                        validadorId: updateData.validadorId != null
                            ? BigInt(updateData.validadorId)
                            : undefined,
                        operadoraId: undefined,
                        carroId: updateData.carroId
                            ? parseInt(updateData.carroId)
                            : undefined,
                        modeloFixoId: updateData.modeloFixoId
                            ? parseInt(updateData.modeloFixoId)
                            : undefined,
                        modeloTurnoId: updateData.modeloTurnoId
                            ? parseInt(updateData.modeloTurnoId)
                            : undefined,
                        rotaId: updateData.rotaId ? parseInt(updateData.rotaId) : undefined,
                    },
                });
                // 3. Retorna o Voucher atualizado com includes
                return await tx.voucher.findUnique({
                    where: { id: voucherId },
                    include: {
                        empresaCliente: true,
                        unidadeCliente: true,
                        motorista: true,
                        carro: true,
                        adminUsuario: true,
                        solicitante: true,
                        operadora: true,
                        modeloFixo: true,
                        modeloTurno: true,
                        rota: true,
                        passageiros: true,
                    },
                });
            }, { isolationLevel: "RepeatableRead", timeout: 30000 });
        },
        editarVouchersEmMassa: editarVouchersEmMassa_1.editarVouchersEmMassa,
        deletarVoucher: async (_, { id }, { req }) => {
            const voucherId = Number(id);
            return prisma_1.prisma.$transaction(async (tx) => {
                await (0, historicoVoucher_1.prepararEdicao)(tx, req, voucherId, true);
                await tx.voucherPassageiro.deleteMany({ where: { voucherId } });
                await tx.voucher.delete({ where: { id: voucherId } });
                return true;
            }, { isolationLevel: "RepeatableRead" });
        },
    },
};
