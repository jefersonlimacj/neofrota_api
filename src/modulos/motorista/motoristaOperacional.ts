import type { Prisma } from "@prisma/client";
import { prisma } from "../../prisma";

export async function validarMotoristasDisponiveis(
  ids: bigint[],
  banco: Pick<Prisma.TransactionClient, "motorista"> = prisma,
) {
  if (!ids.length) return;
  const motorista = await banco.motorista.findFirst({
    where: {
      id: { in: [...new Set(ids)] },
      OR: [{ tipoMotorista: "Excluido" }, { statusMotorista: false }],
    },
    select: { id: true },
  });
  if (motorista) {
    throw new Error(`O motorista #${motorista.id} está inativo ou excluído e não pode receber novos vouchers.`);
  }
}

