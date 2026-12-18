import { Prisma, type NotaOperadora } from "@prisma/client";
import { prisma } from "../../prisma";
import { classificadorCnh } from "../motorista/controleMotoristas";
import { Contexto, exigirAdminNeofrota, falha } from "./auth";

type Alvo = { operadoraId: string };
type Nota = { numero?: string | null; valor?: string | null; emissao: string; pagamento?: string | null };

function identificador(id: string) {
  if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n)
    falha("Operadora inválida.");
  return BigInt(id);
}

function dataCivil(valor: string) {
  const data = new Date(valor + "T00:00:00.000Z");
  if (!/^\d{4}-\d\d-\d\d$/.test(valor) || valor.startsWith("0000") ||
      !Number.isFinite(data.getTime()) || data.toISOString().slice(0, 10) !== valor)
    falha("Data inválida.");
  return data;
}

function apresentar(nota: NotaOperadora) {
  return {
    id: nota.id, numero: nota.numero,
    valor: nota.valor?.toFixed(2) ?? null,
    emissao: nota.emissao.toISOString().slice(0, 10),
    pagamento: nota.pagamento?.toISOString().slice(0, 10) ?? null,
  };
}

export async function perfilOperadora(_: unknown, args: Alvo, ctx: Contexto) {
  await exigirAdminNeofrota(ctx);
  const operadoraId = identificador(args.operadoraId);
  const [empresa, grupos, condutores] = await Promise.all([
    prisma.operadora.findUnique({
      where: { id: operadoraId },
      select: { notas: { orderBy: [{ emissao: "desc" }, { id: "desc" }] } },
    }),
    prisma.voucher.groupBy({ by: ["natureza"], where: { operadoraId }, _count: { _all: true } }),
    prisma.motorista.findMany({
      where: { operadoraId, OR: [{ tipoMotorista: null }, { tipoMotorista: { not: "Excluido" } }] },
      select: { vCnh: true },
    }),
  ]);
  if (!empresa) falha("Operadora não encontrada.");
  const vouchers = { Fixo: 0, Extra: 0, Turno: 0 };
  for (const grupo of grupos) vouchers[grupo.natureza] = grupo._count._all;
  const motoristas = { valida: 0, avencer: 0, vencida: 0, semdata: 0 };
  const situacao = classificadorCnh();
  for (const item of condutores) motoristas[situacao(item.vCnh)]++;
  return { vouchers, motoristas, notas: empresa.notas.map(apresentar) };
}

export async function salvarNotaOperadora(
  _: unknown, args: Alvo & { id?: string | null; data: Nota }, ctx: Contexto,
) {
  await exigirAdminNeofrota(ctx);
  const operadoraId = identificador(args.operadoraId);
  const numero = args.data.numero?.trim() || null;
  if (numero && numero.length > 60) falha("Número de nota muito longo.");
  const emissao = dataCivil(args.data.emissao);
  const pagamento = args.data.pagamento == null ? null : dataCivil(args.data.pagamento);
  if (pagamento && pagamento < emissao) falha("O pagamento não pode anteceder a emissão.");
  const entrada = args.data.valor?.trim();
  if (!entrada && args.id == null) falha("Informe o valor da nota.");
  const formato = entrada?.includes(",")
    ? /^(?:\d+|\d{1,3}(?:\.\d{3})+),\d{1,2}$/
    : /^\d+(?:\.\d{1,2})?$/;
  if (entrada && !formato.test(entrada)) falha("Valor inválido. Use o formato 1.234,56.");
  const valor = entrada ? new Prisma.Decimal(entrada.includes(",")
    ? entrada.replace(/\./g, "").replace(",", ".") : entrada) : undefined;
  if (valor && (valor.lte(0) || valor.gte("10000000000")))
    falha("Informe um valor entre R$ 0,01 e R$ 9.999.999.999,99.");
  const data = { numero, emissao, pagamento, ...(valor && { valor }) };
  if (args.id != null && (!/^[1-9]\d*$/.test(args.id) || Number(args.id) > 2147483647))
    falha("Nota inválida.");
  try {
    const nota = args.id == null
      ? await prisma.notaOperadora.create({ data: { ...data, operadoraId } })
      : await prisma.notaOperadora.update({ where: { id: Number(args.id), operadoraId }, data });
    return apresentar(nota);
  } catch (err) {
    if (["P2025", "P2003"].includes((err as {code?: string}).code ?? ""))
      falha("Nota ou operadora não encontrada.");
    throw err;
  }
}
