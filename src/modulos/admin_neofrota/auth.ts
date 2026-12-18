import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { GraphQLError } from "graphql";
import type { Request } from "express";
import { prisma } from "../../prisma";

export type Contexto = { req: Pick<Request, "headers"> };
export const campos = {
  id: true, nome: true, email: true, perfil: true, ativo: true, criadoEm: true,
} as const;

export function falha(message: string, code = "BAD_USER_INPUT"): never {
  throw new GraphQLError(message, { extensions: { code } });
}

export function identidade(nome: string, email: string) {
  nome = nome.trim();
  email = email.trim().toLowerCase();
  if (!nome || nome.length > 120) falha("Nome inválido.");
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    falha("E-mail inválido.");
  return { nome, email };
}

const derivar = promisify(scrypt);
export async function hashSenha(senha: string) {
  if (senha.length < 12 || senha.length > 256)
    falha("Use uma senha de 12 a 256 caracteres.");
  const salt = randomBytes(16).toString("hex");
  const hash = await derivar(senha, salt, 64) as Buffer;
  return salt + ":" + hash.toString("hex");
}

export async function conferir(senha: string, salvo = "") {
  const [salt, hash] = salvo.split(":");
  const atual = await derivar(senha, salt || "invalido", 64) as Buffer;
  return !!hash && /^[a-f0-9]{128}$/.test(hash) &&
    timingSafeEqual(atual, Buffer.from(hash, "hex"));
}

export const resumo = (token: string) => createHash("sha256").update(token).digest("hex");
export const encerrar = { sessao: null, expira: null };

export async function exigirAdminNeofrota(ctx: Contexto, somenteOwner = false) {
  const token = /^Bearer ([a-f0-9]{64})$/i.exec(ctx.req.headers.authorization || "")?.[1];
  const admin = token && await prisma.adminNeofrota.findUnique({
    where: { sessao: resumo(token), ativo: true, expira: { gt: new Date() } },
    select: { ...campos, sessao: true },
  });
  if (!admin) falha("Sessão administrativa inválida ou expirada.", "UNAUTHENTICATED");
  if (somenteOwner && admin.perfil !== "owner")
    falha("Acesso exclusivo do owner.", "FORBIDDEN");
  return { ...admin, sessao: resumo(token) };
}
