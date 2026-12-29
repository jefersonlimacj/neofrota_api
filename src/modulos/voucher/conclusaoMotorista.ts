import type { Prisma } from "@prisma/client";
import type { Request } from "express";
import { registrarEdicao } from "./historicoVoucher";
import { GraphQLError } from "graphql";

type Presenca = {
  id: string;
  passageiroId: string;
  horarioEmbarqueReal: string;
  statusPresenca: "Presente" | "Ausente";
};

export type Conclusao = {
  id: string;
  assinatura: string;
  reaberturaId?: string | null;
  dataHoraConclusao: string;
  qntTempoParado: number;
  observacaoMotorista?: string | null;
  passageiros: Presenca[];
};

const indisponivel = "Não foi possível concluir este voucher. Atualize a programação.";
const dataValida = (data: string) => typeof data === "string" && Number.isFinite(Date.parse(data));

// A versão é o último retorno a Aberto de cada viagem. Uma consulta por programação.
export async function reaberturas(tx: Prisma.TransactionClient, operadoraId: bigint, ids: number[]) {
  const porVoucher = new Map<number, { id: bigint; instante: Date }>();
  if (!ids.length) return porVoucher;
  const eventos = await tx.historicoVoucher.findMany({
    where: { operadoraId, voucherId: { in: ids }, acao: "UPDATE", passageiroId: null,
      alteracoes: { path: ["status", "depois"], equals: "Aberto" } },
    orderBy: { id: "desc" },
    select: { voucherId: true, id: true, instante: true },
  });
  for (const evento of eventos)
    if (!porVoucher.has(evento.voucherId)) porVoucher.set(evento.voucherId, evento);
  return porVoucher;
}

export async function concluirPeloMotorista(
  tx: Prisma.TransactionClient, req: Request, input: Conclusao, motoristaId: bigint,
  operadoraId: bigint,
) {
  const id = Number(input.id);
  const lista = input.passageiros;
  if (!Number.isSafeInteger(id) || id <= 0 ||
      !dataValida(input.dataHoraConclusao) || !Number.isInteger(input.qntTempoParado) ||
      input.qntTempoParado < 0 || input.qntTempoParado > 4 ||
      !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(input.assinatura) ||
      !Array.isArray(lista)) throw new Error(indisponivel);

  const status: Prisma.VoucherWhereInput["status"] = { in: ["Aberto", "EmAndamento"] };
  const voucher = await tx.voucher.findFirst({
    where: {
      id, motoristaId, operadoraId, status, validacaoCliente: false,
      motorista: { statusMotorista: true, tipoMotorista: { not: "Excluido" } },
      operadora: { statusOperadora: true },
    },
    select: {
      dataHoraConclusao: true, operadoraId: true, motorista: { select: { nome: true, operadoraId: true } },
      valorViagem: true, valorDeslocamento: true, valorHoraParada: true, valorPedagio: true,
      passageiros: { select: { id: true, passageiroId: true } },
    },
  });
  if (!voucher) {
    // A resposta pode ter se perdido depois do commit. Nunca reaplicar o rateio.
    const anterior = await tx.voucher.findFirst({
      where: { id, motoristaId, operadoraId, status: { in: ["Concluido"] },
        motorista: { operadoraId, statusMotorista: true,
          tipoMotorista: { not: "Excluido" } }, operadora: { statusOperadora: true } },
      select: { assinatura: true, dataHoraConclusao: true, observacaoMotorista: true,
        qntTempoParado: true, passageiros: { select: { id: true, passageiroId: true,
          horarioEmbarqueReal: true, statusPresenca: true } } },
    });
    if (anterior && anterior.assinatura === input.assinatura &&
        Number(new Date(anterior.dataHoraConclusao!)) === Date.parse(input.dataHoraConclusao) &&
        anterior.qntTempoParado === input.qntTempoParado &&
        (anterior.observacaoMotorista ?? null) === (input.observacaoMotorista ?? null) &&
        anterior.passageiros.length === lista.length &&
        anterior.passageiros.every(p => lista.some(item =>
          item.id === String(p.id) && item.passageiroId === String(p.passageiroId) &&
          item.statusPresenca === p.statusPresenca && p.horarioEmbarqueReal &&
          Number(new Date(p.horarioEmbarqueReal)) === Date.parse(item.horarioEmbarqueReal))))
      return { id };
    if (anterior?.assinatura && anterior.dataHoraConclusao) {
      throw new GraphQLError("O voucher já tem outra conclusão registrada.", {
        extensions: { code: "VOUCHER_JA_ASSINADO", voucherId: String(id) },
      });
    }
    throw new Error(indisponivel);
  }
  if (voucher.motorista?.operadoraId !== voucher.operadoraId ||
      lista.length !== voucher.passageiros.length) throw new Error(indisponivel);

  const ultima = (await reaberturas(tx, operadoraId, [id])).get(id);
  // Clientes antigos não enviavam a versão. Só nesse caso comparar o instante da coleta.
  const desatualizado = input.reaberturaId != null
    ? input.reaberturaId !== String(ultima?.id ?? 0)
    : ultima && Date.parse(input.dataHoraConclusao) <= ultima.instante.getTime();
  if (desatualizado || (voucher.dataHoraConclusao &&
      Number(new Date(voucher.dataHoraConclusao)) === Date.parse(input.dataHoraConclusao))) {
    throw new GraphQLError("Voucher reaberto. Atualize a viagem antes de assinar novamente.", {
      extensions: { code: "VOUCHER_REABERTO", voucherId: String(id) },
    });
  }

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
  await registrarEdicao(tx, "Conclusão pelo motorista", req, {
    perfil: "Motorista", id: motoristaId, nome: voucher.motorista.nome, operadoraId: voucher.operadoraId,
  }, "AppMotorista");
  const resultado = await tx.voucher.updateMany({
    where: { id, motoristaId, operadoraId, status, validacaoCliente: false },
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
