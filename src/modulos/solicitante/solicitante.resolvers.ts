import { Solicitante } from "@prisma/client";
import { prisma } from "../../prisma";

import jwt from "jsonwebtoken";
// import bcrypt from "bcryptjs";

const JWT_SECRET = "MINHA_CHAVE_SECRETA_SUPER_SECRETA";

export const solicitanteResolvers = {
  Query: {
    solicitantes: () => prisma.solicitante.findMany(),
    solicitanteId: (parent: any, args: any) =>
      prisma.solicitante.findUnique({ where: { id: Number(args.id) } }),
    solicitantesEmpresaClienteId: (parent: any, args: any) =>
      prisma.solicitante.findMany({
        where: { empresaClienteId: Number(args.id) },
        orderBy: { nome: "asc" },
      }),
  },
  Solicitante: {
    id: (parent: Solicitante) => String(parent.id),
    operadoraId: (parent: Solicitante) => {
      if (!parent.operadoraId) return null;
      return prisma.operadora.findUnique({ where: { id: parent.operadoraId } });
    },
    empresaClienteId: (parent: Solicitante) =>
      prisma.empresaCliente.findUnique({
        where: { id: parent.empresaClienteId },
      }),
  },
  Mutation: {
    createSolicitante: (_parent: any, args: any) =>
      prisma.solicitante.create({ data: args.input }),
    updateSolicitante: (_parent: any, args: any) =>
      prisma.solicitante.update({
        where: { id: Number(args.id) },
        data: args.input,
      }),
    deleteSolicitante: (_parent: any, args: any) =>
      prisma.solicitante.delete({ where: { id: Number(args.id) } }),

    loginSolicitante: async (
      _: any,
      { email, senha }: { email: string; senha: string },
    ) => {
      const solicitante = await prisma.solicitante.findUnique({
        where: { email },
        include: { operadora: { select: { statusOperadora: true } } },
      });
      if (!solicitante) {
        throw new Error("Usuário não encontrado.");
      }

      const isValid = solicitante.senha === senha;

      if (!isValid) {
        throw new Error("Senha Incorreta.");
      }
      if (solicitante.operadora?.statusOperadora === false) {
        throw new Error("Operadora desativada. Entre em contato com o administrador.");
      }

      const token = jwt.sign(
        {
          solicitanteId: solicitante.id.toString(),
          empresaClienteId: solicitante.empresaClienteId.toString(),
          operadoraId: solicitante.operadoraId?.toString(),
          role: solicitante.funcao,
        },
        JWT_SECRET,
        { expiresIn: "18h" },
      );

      return {
        token,
        solicitante,
      };
    },
  },

  AuthPayloadSolicitante: {
    solicitante: (parent: { solicitante: Solicitante }) => ({
      ...parent.solicitante,
      id: String(parent.solicitante.id),
    }),
  },
};
