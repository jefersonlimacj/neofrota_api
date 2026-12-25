"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.moduloFinanceiroResolvers = void 0;
const client_1 = require("@prisma/client");
const prisma_1 = require("../../prisma");
const acessoFinanceiro_1 = require("../motorista/acessoFinanceiro");
exports.moduloFinanceiroResolvers = {
    Query: {
        faturamentoParcialOperadoraID: async (_, args) => {
            const vouchers = await prisma_1.prisma.voucher.findMany({
                where: {
                    operadoraId: args.operadoraId,
                    status: args.status,
                    natureza: args.natureza,
                    dataHoraProgramado: {
                        gte: new Date(args.inicio),
                        lt: new Date(args.fim),
                    },
                },
                select: {
                    valorViagem: true,
                    valorDeslocamento: true,
                    valorHoraParada: true,
                    qntTempoParado: true, // Adicionado
                    valorPedagio: true,
                    valorEstacionamento: true,
                },
            });
            const z = new client_1.Prisma.Decimal(0);
            const d = (v) => v ?? z;
            let totalFaturado = z;
            for (const v of vouchers) {
                const horaParadaTotal = d(v.valorHoraParada).mul(v.qntTempoParado ?? 0);
                const subtotalVoucher = d(v.valorViagem)
                    .plus(d(v.valorDeslocamento))
                    .plus(horaParadaTotal)
                    .plus(d(v.valorPedagio))
                    .plus(d(v.valorEstacionamento));
                totalFaturado = totalFaturado.plus(subtotalVoucher);
            }
            return {
                operadoraId: String(args.operadoraId),
                qtdVouchers: vouchers.length,
                totalFaturado: totalFaturado.toFixed(2),
            };
        },
        faturamentoEmpresaClienteId: async (_, args) => {
            const vouchers = await prisma_1.prisma.voucher.findMany({
                where: {
                    empresaClienteId: args.empresaClienteId,
                    status: args.status,
                    natureza: args.natureza,
                    dataHoraProgramado: {
                        gte: new Date(args.inicio),
                        lt: new Date(args.fim),
                    },
                },
                select: {
                    valorViagem: true,
                    valorDeslocamento: true,
                    valorHoraParada: true,
                    qntTempoParado: true,
                    valorPedagio: true,
                    valorEstacionamento: true,
                },
            });
            const z = new client_1.Prisma.Decimal(0);
            const d = (v) => v ?? z;
            let totalFaturado = z;
            for (const v of vouchers) {
                const horaParadaTotal = d(v.valorHoraParada).mul(v.qntTempoParado ?? 0); // Multiplicação aplicada
                const subtotalVoucher = d(v.valorViagem)
                    .plus(d(v.valorDeslocamento))
                    .plus(horaParadaTotal)
                    .plus(d(v.valorPedagio))
                    .plus(d(v.valorEstacionamento));
                totalFaturado = totalFaturado.plus(subtotalVoucher);
            }
            return {
                empresaCliente: String(args.empresaClienteId),
                qntVouchers: vouchers.length,
                totalFaturado: totalFaturado.toFixed(2),
            };
        },
        faturamentoRepasseParcialOperadoraID: async (_, args) => {
            const vouchers = await prisma_1.prisma.voucher.findMany({
                where: {
                    operadoraId: args.operadoraId,
                    status: args.status,
                    natureza: args.natureza,
                    dataHoraProgramado: {
                        gte: new Date(args.inicio),
                        lt: new Date(args.fim),
                    },
                },
                select: {
                    valorViagemRepasse: true,
                    valorDeslocamentoRepasse: true,
                    valorHoraParada: true, // Mantive como no original, se for Repasse mude para valorHoraParadaRepasse
                    qntTempoParado: true, // Adicionado
                    valorPedagio: true,
                    valorEstacionamento: true,
                },
            });
            const z = new client_1.Prisma.Decimal(0);
            const d = (v) => v ?? z;
            let totalFaturado = z;
            for (const v of vouchers) {
                const horaParadaTotal = d(v.valorHoraParada).mul(v.qntTempoParado ?? 0);
                const subtotalVoucher = d(v.valorViagemRepasse)
                    .plus(d(v.valorDeslocamentoRepasse))
                    .plus(horaParadaTotal)
                    .plus(d(v.valorPedagio))
                    .plus(d(v.valorEstacionamento));
                totalFaturado = totalFaturado.plus(subtotalVoucher);
            }
            return {
                operadoraId: String(args.operadoraId),
                qtdVouchers: vouchers.length,
                totalFaturado: totalFaturado.toFixed(2),
            };
        },
        faturamentoTotalOperadoraID: async (_, args) => {
            const vouchers = await prisma_1.prisma.voucher.findMany({
                where: {
                    operadoraId: args.operadoraId,
                    status: args.status,
                    dataHoraProgramado: {
                        gte: new Date(args.inicio),
                        lt: new Date(args.fim),
                    },
                },
                select: {
                    valorViagem: true,
                    valorDeslocamento: true,
                    valorHoraParada: true,
                    qntTempoParado: true, // Adicionado
                    valorPedagio: true,
                    valorEstacionamento: true,
                },
            });
            const z = new client_1.Prisma.Decimal(0);
            const d = (v) => v ?? z;
            let totalFaturado = z;
            for (const v of vouchers) {
                const horaParadaTotal = d(v.valorHoraParada).mul(v.qntTempoParado ?? 0);
                const subtotalVoucher = d(v.valorViagem)
                    .plus(d(v.valorDeslocamento))
                    .plus(horaParadaTotal)
                    .plus(d(v.valorPedagio))
                    .plus(d(v.valorEstacionamento));
                totalFaturado = totalFaturado.plus(subtotalVoucher);
            }
            return {
                operadoraId: String(args.operadoraId),
                qtdVouchers: vouchers.length,
                totalFaturado: totalFaturado.toFixed(2),
            };
        },
        faturamentoDiarioOperadora: async (_, args) => {
            const vouchers = await prisma_1.prisma.voucher.findMany({
                where: {
                    operadoraId: args.operadoraId,
                    dataHoraProgramado: {
                        gte: new Date(args.inicio),
                        lt: new Date(args.fim),
                    },
                },
                select: {
                    dataHoraProgramado: true,
                    valorViagem: true,
                    valorDeslocamento: true,
                    valorHoraParada: true,
                    qntTempoParado: true, // Adicionado
                    valorPedagio: true,
                    valorEstacionamento: true,
                },
            });
            const z = new client_1.Prisma.Decimal(0);
            const d = (v) => v ?? z;
            const faturamentoPorDia = {};
            for (const voucher of vouchers) {
                const data = new Date(voucher.dataHoraProgramado);
                const dia = String(data.getDate()).padStart(2, "0");
                // Aplicando a multiplicação correta aqui também
                const horaParadaTotal = d(voucher.valorHoraParada).mul(voucher.qntTempoParado ?? 0);
                const totalVoucher = d(voucher.valorViagem)
                    .plus(d(voucher.valorDeslocamento))
                    .plus(horaParadaTotal)
                    .plus(d(voucher.valorPedagio))
                    .plus(d(voucher.valorEstacionamento));
                if (!faturamentoPorDia[dia]) {
                    faturamentoPorDia[dia] = z;
                }
                faturamentoPorDia[dia] = faturamentoPorDia[dia].plus(totalVoucher);
            }
            const dataRecharts = Object.entries(faturamentoPorDia).map(([dia, valor]) => ({
                dia,
                valor: Number(valor.toFixed(2)),
            }));
            dataRecharts.sort((a, b) => Number(a.dia) - Number(b.dia));
            return dataRecharts;
        },
        resumoFaturamento: async (_, args, { req }) => {
            await (0, acessoFinanceiro_1.exigirFinanceiro)(req);
            const dataInicio = new Date(`${args.ano}-01-01T00:00:00.000Z`);
            const dataFim = new Date(`${args.ano}-12-31T23:59:59.999Z`);
            const vouchers = await prisma_1.prisma.voucher.findMany({
                where: {
                    motoristaId: Number(args.motoristaId),
                    status: "Concluido",
                    dataHoraProgramado: {
                        gte: dataInicio,
                        lte: dataFim,
                    },
                },
                select: {
                    dataHoraProgramado: true,
                    valorViagemRepasse: true,
                    valorDeslocamentoRepasse: true,
                    valorHoraParadaRepasse: true,
                    qntTempoParado: true,
                    valorPedagio: true,
                    valorEstacionamento: true,
                },
            });
            const z = new client_1.Prisma.Decimal(0);
            const d = (v) => v ?? z;
            const faturamentoAgrupado = vouchers.reduce((acc, voucher) => {
                const mes = voucher.dataHoraProgramado.getUTCMonth() + 1;
                if (!acc[mes]) {
                    acc[mes] = {
                        mes,
                        totalCorridas: 0,
                        valorViagemRepasse: z,
                        valorDeslocamentoRepasse: z,
                        valorHoraParadaRepasse: z,
                        valorPedagio: z,
                        valorEstacionamento: z,
                        faturamentoTotal: z,
                    };
                }
                const viagem = d(voucher.valorViagemRepasse);
                const deslocamento = d(voucher.valorDeslocamentoRepasse);
                const pedagio = d(voucher.valorPedagio);
                const estacionamento = d(voucher.valorEstacionamento);
                const horaParada = d(voucher.valorHoraParadaRepasse).mul(voucher.qntTempoParado ?? 0);
                acc[mes].totalCorridas += 1;
                acc[mes].valorViagemRepasse = acc[mes].valorViagemRepasse.plus(viagem);
                acc[mes].valorDeslocamentoRepasse = acc[mes].valorDeslocamentoRepasse.plus(deslocamento);
                acc[mes].valorHoraParadaRepasse = acc[mes].valorHoraParadaRepasse.plus(horaParada);
                acc[mes].valorPedagio = acc[mes].valorPedagio.plus(pedagio);
                acc[mes].valorEstacionamento = acc[mes].valorEstacionamento.plus(estacionamento);
                acc[mes].faturamentoTotal = acc[mes].faturamentoTotal
                    .plus(viagem)
                    .plus(deslocamento)
                    .plus(horaParada)
                    .plus(pedagio)
                    .plus(estacionamento);
                return acc;
            }, {});
            // Converter Decimals para Number/String no final para garantir o retorno correto do GraphQL
            const resultadoFinal = Object.values(faturamentoAgrupado)
                .map((item) => ({
                ...item,
                valorViagemRepasse: Number(item.valorViagemRepasse.toFixed(2)),
                valorDeslocamentoRepasse: Number(item.valorDeslocamentoRepasse.toFixed(2)),
                valorHoraParadaRepasse: Number(item.valorHoraParadaRepasse.toFixed(2)),
                valorPedagio: Number(item.valorPedagio.toFixed(2)),
                valorEstacionamento: Number(item.valorEstacionamento.toFixed(2)),
                faturamentoTotal: Number(item.faturamentoTotal.toFixed(2)),
            }))
                .sort((a, b) => b.mes - a.mes);
            return resultadoFinal;
        },
    },
};
