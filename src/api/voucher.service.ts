import { registrarOrigem } from "../modulos/voucher/historicoVoucher";

import { prisma } from '../prisma';
import { validarMotoristasDisponiveis } from '../modulos/motorista/motoristaOperacional';

export const executarCriacaoVoucher = async (input: any) => {
  const { passageiros, ...voucherData } = input;
  const motoristaId = BigInt(voucherData.motoristaId);

  try {
    await validarMotoristasDisponiveis([motoristaId]);
    return await prisma.$transaction(async tx => {
      await registrarOrigem(tx, "Agendamento");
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
            create: passageiros.map((p: any) => ({
              passageiroId: BigInt(p.passageiroId),
              horarioEmbarqueReal: p.horarioEmbarqueReal,
              rateio: p.rateio ? parseFloat(p.rateio) : undefined,
              statusPresenca: p.statusPresenca || "Agendado",
            })),
          },
        },
      });
    });
  } catch (error) {
    console.error("Erro ao criar voucher via Cron:", error);
    throw error;
  }
};
