"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validarMotoristasDisponiveis = validarMotoristasDisponiveis;
const prisma_1 = require("../../prisma");
async function validarMotoristasDisponiveis(ids, banco = prisma_1.prisma) {
    if (!ids.length)
        return;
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
