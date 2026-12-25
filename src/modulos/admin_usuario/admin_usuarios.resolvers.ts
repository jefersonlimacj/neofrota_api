import { AdminUsuario } from "@prisma/client";
import { prisma } from "../../prisma";

import jwt from "jsonwebtoken";
// import bcrypt from "bcryptjs";

const JWT_SECRET = "MINHA_CHAVE_SECRETA_SUPER_SECRETA";

export const versaoAcessoMotorista = 1;

export function lerSessao(authorization?: string) {
  try {
    const token = authorization?.match(/^Bearer (\S+)$/i)?.[1];
    const sessao = token && jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
    if (sessao && typeof sessao !== "string") {
      if (sessao.motoristaId && sessao.versaoAcesso !== versaoAcessoMotorista) return;
      return sessao;
    }
  } catch {
    // Token inválido ou expirado.
  }
}

export function obterAdminId(authorization?: string, mensagem = "Entre novamente para importar o CSV.") {
  const sessao = lerSessao(authorization);
  if (sessao && /^[1-9]\d{0,18}$/.test(sessao.adminUsuarioId)) {
    const id = BigInt(sessao.adminUsuarioId);
    if (id <= 9223372036854775807n) return id;
  }
  throw new Error(mensagem);
}

export const adminUsuarioResolvers = {
  Query: {
    adminUsuarios() {
      return prisma.adminUsuario.findMany();
    },
    adminUsuario: async (_: any, { id }: { id: string }) => {
      const adm = await prisma.adminUsuario.findUnique({
        where: { id: parseInt(id) },
      });
      return adm;
    },
    adminUsuariosByOperadora(_: any, args: { operadoraId: string }) {
      return prisma.adminUsuario.findMany({
        where: { operadoraId: parseInt(args.operadoraId) },
        orderBy: { nome: "asc" },
      });
    },
  },

  AdminUsuario: {
    id: (parent: AdminUsuario) => String(parent.id),
    operadora: (parent: AdminUsuario) => {
      if (!parent.operadoraId) return null;
      return prisma.operadora.findUnique({
        where: { id: parent.operadoraId },
      });
    },
    dataCriacao: (parent: AdminUsuario) => {
      return parent.dataCriacao
        ? new Date(parent.dataCriacao).toISOString()
        : null;
    },
  },

  Mutation: {
    createAdminUsuario: async (_: any, { data }: any) => {
      return prisma.adminUsuario.create({
        data: {
          ...data,
          operadoraId: data.operadoraId ? parseInt(data.operadoraId) : null,
        },
      });
    },

    updateAdminUsuario: async (_: any, { id, data }: any) => {
      return prisma.adminUsuario.update({
        where: { id: parseInt(id) },
        data: {
          ...data,
          operadoraId: data.operadoraId ? parseInt(data.operadoraId) : null,
        },
      });
    },

    deleteAdminUsuario: async (_: any, { id }: any) => {
      return prisma.adminUsuario.delete({
        where: { id: parseInt(id) },
      });
    },

    login: async (
      _: any,
      { email, senha }: { email: string; senha: string },
    ) => {
      const adminUsuario = await prisma.adminUsuario.findUnique({
        where: { email },
        include: { operadora: { select: { statusOperadora: true } } },
      });

      if (!adminUsuario) {
        throw new Error("Usuário não encontrado.");
      }

      const isValid = adminUsuario.senha === senha;

      if (!isValid) {
        throw new Error("Email ou senha inválidos.");
      }
      if (adminUsuario.operadora?.statusOperadora === false) {
        throw new Error("Operadora desativada. Entre em contato com o administrador.");
      }

      const token = jwt.sign(
        {
          adminUsuarioId: adminUsuario.id.toString(),
          operadoraId: adminUsuario.operadoraId?.toString(),
          role: adminUsuario.funcao,
        },
        JWT_SECRET,
        { expiresIn: "18h" },
      );

      return {
        token,
        adminUsuario,
      };
    },
  },

  AuthPayload: {
    adminUsuario: (parent: { adminUsuario: AdminUsuario }) => ({
      ...parent.adminUsuario,
      id: String(parent.adminUsuario.id),
    }),
  },
};
