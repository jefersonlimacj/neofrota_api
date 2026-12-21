"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.executarCriacaoVoucher = void 0;
const historicoVoucher_1 = require("../modulos/voucher/historicoVoucher");
const prisma_1 = require("../prisma");
const motoristaOperacional_1 = require("../modulos/motorista/motoristaOperacional");
const executarCriacaoVoucher = async (input) => {
    const { passageiros, ...voucherData } = input;
    const motoristaId = BigInt(voucherData.motoristaId);
    try {
        await (0, motoristaOperacional_1.validarMotoristasDisponiveis)([motoristaId]);
        return await prisma_1.prisma.$transaction(async (tx) => {
            await (0, historicoVoucher_1.registrarOrigem)(tx, "Agendamento");
            return tx.voucher.create({
                data: {
                    ...voucherData,
                    // Conversões necessárias para o Prisma/Postgres
                    empresaClienteId: BigInt(voucherData.empresaClienteId),
                    unidadeClienteId: BigInt(voucherData.unidadeClienteId),
                    motoristaId,
                    solicitanteId: BigInt(voucherData.solicitanteId),
                    adminUsuarioId: BigInt(voucherData.adminUsuarioId),
                    operadoraId: BigInt(voucherData.operadoraId),
                    carroId: parseInt(voucherData.carroId),
                    modeloFixoId: voucherData.modeloFixoId ? parseInt(voucherData.modeloFixoId) : undefined,
                    modeloTurnoId: voucherData.modeloTurnoId ? parseInt(voucherData.modeloTurnoId) : undefined,
                    rotaId: voucherData.rotaId ? parseInt(voucherData.rotaId) : undefined,
                    passageiros: {
                        create: passageiros.map((p) => ({
                            passageiroId: BigInt(p.passageiroId),
                            horarioEmbarqueReal: p.horarioEmbarqueReal,
                            rateio: p.rateio ? parseFloat(p.rateio) : undefined,
                            statusPresenca: p.statusPresenca || "Agendado",
                        })),
                    },
                },
            });
        });
    }
    catch (error) {
        console.error("Erro ao criar voucher via Cron:", error);
        throw error;
    }
};
exports.executarCriacaoVoucher = executarCriacaoVoucher;
