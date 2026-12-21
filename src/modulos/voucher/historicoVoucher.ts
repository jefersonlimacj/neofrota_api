import type { Prisma } from "@prisma/client";
import type { Request } from "express";
import { prisma } from "../../prisma";
import { lerSessao, obterAdminId } from "../admin_usuario/admin_usuarios.resolvers";

export type ContextoVoucher = { req: Request };
type Autor = {
  perfil: "Operador" | "Motorista" | "Solicitante";
  id: bigint; nome: string | null; operadoraId: bigint; empresaClienteId?: bigint;
};
const entrar = "Entre novamente para acessar os vouchers.";

export async function identificarAutor(tx: Prisma.TransactionClient, req: Request): Promise<Autor> {
  const sessao = lerSessao(req.headers.authorization);
  if (!sessao) throw new Error(entrar);
  if (sessao.adminUsuarioId) {
    const conta = await tx.adminUsuario.findUnique({
      where: { id: BigInt(sessao.adminUsuarioId) },
      select: { nome: true, id: true, statusAdminOperadora: true, operadoraId: true,
        operadora: { select: { statusOperadora: true } } },
    });
    if (conta?.operadoraId && conta.statusAdminOperadora !== false && conta.operadora?.statusOperadora !== false)
      return { perfil: "Operador", id: conta.id, nome: conta.nome, operadoraId: conta.operadoraId };
  } else if (sessao.motoristaId) {
    const conta = await tx.motorista.findUnique({
      where: { id: BigInt(sessao.motoristaId) },
      select: { nome: true, id: true, statusMotorista: true, operadoraId: true, tipoMotorista: true },
    });
    if (conta?.operadoraId && conta.statusMotorista !== false && conta.tipoMotorista !== "Excluido")
      return { perfil: "Motorista", id: conta.id, nome: conta.nome, operadoraId: conta.operadoraId };
  } else if (sessao.solicitanteId) {
    const conta = await tx.solicitante.findUnique({
      where: { id: BigInt(sessao.solicitanteId) },
      select: { nome: true, id: true, statusSolicitante: true, empresaClienteId: true,
        empresaCliente: { select: { operadoraId: true } } },
    });
    if (conta?.statusSolicitante && conta.empresaCliente.operadoraId)
      return { perfil: "Solicitante", id: conta.id, nome: conta.nome,
        empresaClienteId: conta.empresaClienteId, operadoraId: conta.empresaCliente.operadoraId };
  }
  throw new Error(entrar);
}

export async function registrarEdicao(
  tx: Prisma.TransactionClient, origem: string, req: Request, autor: Autor,
  tela = req.headers["x-neofrota-tela"],
) {
  // Somente a configuração do servidor pode suspender a auditoria de edições.
  if (process.env.HISTORICO_EDICAO_VOUCHER === "false") {
    await tx.$queryRaw`SELECT set_config('neofrota.auditoria', ${'{"edicao":"sem_historico"}'}, true)`;
    return;
  }
  await registrarOrigem(tx, origem, req, autor, tela, process.env.HISTORICO_EDICAO_VOUCHER === "tolerante");
}

export async function registrarOrigem(tx: Prisma.TransactionClient, origem: string, req?: Request, autor?: Autor,
  tela = req?.headers["x-neofrota-tela"], tolerante = false) {
  const contexto = JSON.stringify({
    edicao: tolerante ? "tolerante" : undefined,
    origem, perfil: autor?.perfil ?? (req ? "Desconhecido" : "Sistema"),
    autorId: autor?.id.toString(), autorNome: autor?.nome,
    tela: typeof tela === "string" && ["Relatorios", "Edicao", "PortalCliente", "AppMotorista", "AppOperadora", "Web"].includes(tela)
      ? tela : undefined,
    ip: req?.ip,
  });
  // true limita o contexto à transação, inclusive ao reutilizar conexões do pool.
  await tx.$queryRaw`SELECT set_config('neofrota.auditoria', ${contexto}, true)`;
}

export async function prepararEdicao(tx: Prisma.TransactionClient, req: Request, id: number, excluir = false) {
  const autor = await identificarAutor(tx, req);
  const where = { id, operadoraId: autor.operadoraId, empresaClienteId: autor.empresaClienteId,
    motoristaId: autor.perfil === "Motorista" ? autor.id : undefined };
  if ((excluir && autor.perfil !== "Operador") || !await tx.voucher.count({ where }))
    throw new Error("Voucher indisponível para este usuário.");
  if (excluir) await registrarOrigem(tx, "Exclusão", req, autor);
  else await registrarEdicao(tx, "Edição individual", req, autor);
  return autor;
}

export async function historicoVoucher(_: unknown, args: { voucherId: number; antes?: string }, { req }: ContextoVoucher) {
  const id = obterAdminId(req.headers.authorization, entrar);
  const admin = await prisma.adminUsuario.findUnique({
    where: { id }, select: { operadoraId: true, statusAdminOperadora: true, funcao: true,
      operadora: { select: { statusOperadora: true } } },
  });
  if (!admin?.operadoraId || admin.statusAdminOperadora === false || admin.operadora?.statusOperadora === false)
    throw new Error(entrar);
  const eventos = await prisma.historicoVoucher.findMany({
    where: { voucherId: args.voucherId, operadoraId: admin.operadoraId,
      id: args.antes ? { lt: BigInt(args.antes) } : undefined },
    orderBy: { id: "desc" }, take: 50,
  });
  return eventos.map(e => ({
    ...e, id: String(e.id), instante: e.instante.toISOString(), autorId: e.autorId?.toString(),
    passageiroId: e.passageiroId?.toString(), ip: admin.funcao === "Master" ? e.ip : null,
    alteracoes: Object.entries(e.alteracoes as Record<string, object>).map(([campo, valores]) => ({ campo, ...valores })),
  }));
}
