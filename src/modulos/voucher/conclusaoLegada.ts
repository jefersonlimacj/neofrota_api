import type { Prisma } from "@prisma/client";
import type { Request } from "express";
import { registrarEdicao } from "./historicoVoucher";

type Presenca = {
  id: string;
  passageiroId: string;
  horarioEmbarqueReal: string;
  statusPresenca: "Presente" | "Ausente";
  rateio: number;
};

type Conclusao = {
  id: string;
  assinatura: string;
  dataHoraConclusao: string;
  qntTempoParado: number;
  observacaoMotorista?: string | null;
  status: string;
  passageiros: Presenca[];
};

// A versão antiga reenvia as tarifas exibidas. Nunca gravar esses valores.
const campos = new Set([
  "id", "assinatura", "dataHoraConclusao", "qntTempoParado", "observacaoMotorista",
  "status", "passageiros", "valorViagem", "valorViagemRepasse", "valorDeslocamento",
  "valorDeslocamentoRepasse", "valorHoraParada", "valorHoraParadaRepasse",
  "valorPedagio", "valorEstacionamento",
]);
const indisponivel = "Não foi possível concluir este voucher. Atualize a programação.";
const dataValida = (data: string) => typeof data === "string" && Number.isFinite(Date.parse(data));

export async function concluirLegado(
  tx: Prisma.TransactionClient, req: Request, input: Conclusao, motoristaId: bigint,
) {
  const id = Number(input.id);
  const lista = input.passageiros;
  if (!Number.isSafeInteger(id) || id <= 0 || input.status !== "Concluido" ||
      Object.keys(input).some(campo => !campos.has(campo)) ||
      !dataValida(input.dataHoraConclusao) || !Number.isInteger(input.qntTempoParado) ||
      input.qntTempoParado < 0 || input.qntTempoParado > 4 ||
      !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(input.assinatura) ||
      !Array.isArray(lista)) throw new Error(indisponivel);

  const voucher = await tx.voucher.findFirst({
    where: {
      id, motoristaId, status: "Aberto", validacaoCliente: false,
      motorista: { statusMotorista: true, tipoMotorista: { not: "Excluido" } },
      operadora: { statusOperadora: true },
    },
    select: {
      operadoraId: true, motorista: { select: { nome: true, operadoraId: true } },
      valorViagem: true, valorDeslocamento: true, valorHoraParada: true, valorPedagio: true,
      passageiros: { select: { id: true, passageiroId: true } },
    },
  });
  if (!voucher || voucher.motorista?.operadoraId !== voucher.operadoraId ||
      lista.length !== voucher.passageiros.length) throw new Error(indisponivel);

  const vinculos = new Map(voucher.passageiros.map(p => [String(p.id), String(p.passageiroId)]));
  for (const p of lista) {
    if (!p.id || vinculos.get(p.id) !== p.passageiroId || !vinculos.delete(p.id) ||
        !dataValida(p.horarioEmbarqueReal) || !["Presente", "Ausente"].includes(p.statusPresenca))
      throw new Error(indisponivel);
  }
  const presentes = lista.filter(p => p.statusPresenca === "Presente").length;
  const total = Number(voucher.valorViagem) + Number(voucher.valorDeslocamento) +
    Number(voucher.valorHoraParada) + Number(voucher.valorPedagio);
  const rateio = presentes ? total / presentes : 0;
  await registrarEdicao(tx, "Conclusão pelo app antigo", req, {
    perfil: "Motorista", id: motoristaId, nome: voucher.motorista.nome, operadoraId: voucher.operadoraId,
  }, "AppMotorista");
  const resultado = await tx.voucher.updateMany({
    where: { id, motoristaId, status: "Aberto", validacaoCliente: false },
    data: {
      status: "Concluido", assinatura: input.assinatura, dataHoraConclusao: input.dataHoraConclusao,
      qntTempoParado: input.qntTempoParado, observacaoMotorista: input.observacaoMotorista,
    },
  });
  if (resultado.count !== 1) throw new Error(indisponivel);
  for (const p of lista) {
    await tx.voucherPassageiro.update({
      where: { id: Number(p.id), voucherId: id },
      data: {
        statusPresenca: p.statusPresenca, horarioEmbarqueReal: p.horarioEmbarqueReal,
        rateio: p.statusPresenca === "Presente" ? rateio : 0,
      },
    });
  }
  return { id };
}
