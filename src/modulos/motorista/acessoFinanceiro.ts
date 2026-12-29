import type { Request } from "express";
import { prisma } from "../../prisma";
import { lerSessao } from "../admin_usuario/admin_usuarios.resolvers";
import { validarVersaoMotorista } from "./versaoApp";

async function consultar(req: Request) {
  validarVersaoMotorista(req);
  const sessao = lerSessao(req.headers.authorization);
  if (!sessao?.motoristaId || !sessao.operadoraId) return null;
  const conta = await prisma.motorista.findUnique({
    where: { id: BigInt(sessao.motoristaId) },
    select: {
      id: true, email: true, tipoMotorista: true, statusMotorista: true, operadoraId: true,
      operadora: { select: { statusOperadora: true } },
    },
  });
  if (!conta?.statusMotorista || !conta.email || conta.tipoMotorista === "Excluido" ||
      !conta.operadora?.statusOperadora || conta.operadoraId?.toString() !== sessao.operadoraId) return null;
  return {
    motoristaId: conta.id.toString(), operadoraId: String(sessao.operadoraId),
    email: conta.email, tipoMotorista: conta.tipoMotorista,
  };
}

// Compartilha a validação só entre os campos da mesma requisição GraphQL.
const sessoes = new WeakMap<Request, ReturnType<typeof consultar>>();
export function sessaoMotorista(req: Request) {
  let sessao = sessoes.get(req);
  if (!sessao) {
    sessao = consultar(req);
    sessoes.set(req, sessao);
  }
  return sessao;
}

export async function exigirMotorista(req: Request) {
  const conta = await sessaoMotorista(req);
  if (!conta) throw new Error("Entre novamente para acessar os vouchers.");
  return conta;
}

const restricoes = new WeakMap<Request, Promise<boolean>>();
export function financeiroRestrito(req: Request) {
  let acesso = restricoes.get(req);
  if (!acesso) {
    const sessao = lerSessao(req.headers.authorization);
    acesso = sessao?.motoristaId
      ? sessaoMotorista(req).then(conta => conta?.tipoMotorista !== "Agregado")
      : Promise.resolve(req.headers["x-neofrota-tela"] === "AppMotorista" ||
          (!!req.headers.authorization && !sessao));
    restricoes.set(req, acesso);
  }
  return acesso;
}

export async function exigirFinanceiro(req: Request) {
  if (await financeiroRestrito(req)) throw new Error("Perfil sem acesso financeiro.");
}
