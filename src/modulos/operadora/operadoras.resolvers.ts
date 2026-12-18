import { Operadora } from "@prisma/client";
import { prisma } from "../../prisma";
import { Contexto, exigirAdminNeofrota, falha } from "../admin_neofrota/auth";

export const operadoraResolvers = {
  Query: {
    operadoras() {
      return prisma.operadora.findMany();
      // return listOperadoras;
    },

    async operadoraId(_: any, args: { id: string }) {
      return prisma.operadora.findUnique({
        where: { id: parseInt(args.id, 10) },
      });
    },
  },
  Operadora: {
    id: (parent: Operadora) => {
      return String(parent.id);
    },
    dataCriacao: (parent: Operadora) => {
      return parent.dataCriacao
        ? new Date(parent.dataCriacao).toISOString()
        : null;
    },
  },
  Mutation: {
    async definirStatusOperadora(_: unknown, { id, ativa }: { id: string; ativa: boolean }, ctx: Contexto) {
      await exigirAdminNeofrota(ctx, true);
      if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n)
        falha("ID de operadora inválido.");
      return prisma.operadora.update({
        where: { id: BigInt(id) },
        data: { statusOperadora: ativa },
      });
    },
    async createOperadora(_: any, args: { data: any }, ctx: Contexto) {
      await exigirAdminNeofrota(ctx);
      if (!args.data.nome?.trim()) falha("Informe o nome da operadora.");
      return prisma.operadora.create({ data: args.data });
    },
    async updateOperadora(_: any, args: { id: string; data: any }, ctx: Contexto) {
      await exigirAdminNeofrota(ctx);
      if ("nome" in args.data && !args.data.nome?.trim()) falha("Informe o nome da operadora.");
      return prisma.operadora.update({
        where: { id: parseInt(args.id, 10) },
        data: args.data,
      });
    },
    async deleteOperadora(_: any, args: { id: string }, ctx: Contexto) {
      await exigirAdminNeofrota(ctx, true);
      return prisma.operadora.delete({ where: { id: parseInt(args.id, 10) } });
    },
  },
};
