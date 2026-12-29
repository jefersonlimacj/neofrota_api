import { Motorista, Prisma } from "@prisma/client";
import { prisma } from "../../prisma";
import { obterAdminId, versaoAcessoMotorista } from "../admin_usuario/admin_usuarios.resolvers";
import { listarMotoristasParaControle, type FiltroControleMotoristas } from "./controleMotoristas";

import jwt from "jsonwebtoken";
import type { Request } from "express";
import { sessaoMotorista } from "./acessoFinanceiro";
import { atualizacaoObrigatoriaIOS, politicaAppMotorista, validarVersaoMotorista } from "./versaoApp";

const JWT_SECRET = "MINHA_CHAVE_SECRETA_SUPER_SECRETA";

type ContextoMotorista = { req: Request };

async function operadoraDaSessao({ req }: ContextoMotorista) {
  const id = obterAdminId(req.headers.authorization, "Entre novamente para gerenciar motoristas.");
  const admin = await prisma.adminUsuario.findUnique({
    where: { id },
    select: { operadoraId: true, statusAdminOperadora: true },
  });
  if (!admin?.operadoraId || admin.statusAdminOperadora === false) {
    throw new Error("Esta sessão não tem acesso à gestão de motoristas.");
  }
  return admin.operadoraId;
}

function idDoMotorista(id: string) {
  if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n) {
    throw new Error("Motorista inválido.");
  }
  return BigInt(id);
}

export const motoristaResolvers = {
  Query: {
    politicaAppMotorista,
    appStoreIdAtualizacaoObrigatoria: (_: unknown, _args: unknown, { req }: ContextoMotorista) =>
      atualizacaoObrigatoriaIOS(req),
    sessaoMotorista: (_: unknown, _args: unknown, { req }: ContextoMotorista) => sessaoMotorista(req),
    async motoristasParaControle(
      _: unknown,
      { filtro }: { filtro: FiltroControleMotoristas },
      contexto: ContextoMotorista,
    ) {
      return listarMotoristasParaControle(await operadoraDaSessao(contexto), filtro);
    },

    motoristas() {
      return prisma.motorista.findMany();
    },

    motorista(_: any, args: { id: any }) {
      return prisma.motorista.findUnique({
        where: { id: Number(args.id) },
      });
    },

    motoristasAgregados(_: any, { operadoraId }: { operadoraId: any }) {
      return prisma.motorista.findMany({
        where: { tipoMotorista: "Agregado", operadoraId: Number(operadoraId) },
      });
    },

    motoristasOperadora(
      _: any,
      args: {
        id: any;
        orderBy?: {
          field: "nome" | "email" | "dataCriacao";
          direction: "asc" | "desc";
        };
      },
    ) {
      let orderByClause = {};
      // Converter campo para snake_case para o Prisma
      const fieldMap = {
        nome: "nome",
        email: "email",
        dataCriacao: "data_criacao",
      };

      if (args.orderBy) {
        const prismaField = fieldMap[args.orderBy.field] || args.orderBy.field;
        orderByClause = {
          [prismaField]: args.orderBy.direction,
        };
      } else {
        orderByClause = {
          nome: "asc",
        };
      }

      return prisma.motorista.findMany({
        where: { operadoraId: Number(args.id) },
        orderBy: orderByClause,
        include: { carro: { select: { placa: true } } },
      });
    },
  },

  Motorista: {
    id: (obj: Motorista) => String(obj.id),
    veiculosControle: (motorista: { veiculosControle?: unknown[] }) =>
      motorista.veiculosControle ?? [],

    placasVinculadas: async (motorista: Motorista & { carro?: { placa: string }[] }) => {
      const carros = motorista.carro ?? await prisma.carro.findMany({
        where: { motoristaId: motorista.id },
        select: { placa: true },
      });
      return carros.map(({ placa }) => placa);
    },

    operadoraId: (obj: Motorista) => {
      if (!obj.operadoraId) return null;
      return prisma.operadora.findUnique({
        where: { id: obj.operadoraId },
      });
    },

    vCnh: (obj: Motorista) => {
      if (!obj.vCnh) return null;
      return new Date(obj.vCnh);
    },

    statusCnh: (parent: Motorista) => {

      if (!parent.vCnh) {
        return false;
      }

      const hoje = new Date();
      const dataVencimento = new Date(parent.vCnh);
      const dataGatilho = new Date(dataVencimento);
      dataGatilho.setDate(dataVencimento.getDate() - 1);

      return hoje < dataGatilho;
    },

    statusMotorista: (parent: Motorista) => {
      return parent.statusMotorista;
    },

    dataCriacao: (parent: Motorista) => {
      return parent.dataCriacao
        ? new Date(parent.dataCriacao).toISOString()
        : null;
    },
  },

  Mutation: {
    async restaurarMotorista(
      _: unknown,
      { id, tipo }: { id: string; tipo: "Agregado" | "Funcionario" },
      contexto: ContextoMotorista,
    ) {
      const operadoraId = await operadoraDaSessao(contexto);
      const where = { id: idDoMotorista(id), operadoraId, tipoMotorista: "Excluido" };
      const motorista = await prisma.motorista.findFirst({ where, select: { email: true } });
      if (!motorista) throw new Error("Motorista excluído não encontrado nesta operadora.");

      const email = motorista.email?.replace(/^(?:\(deletado\))+/i, "") || null;
      try {
        return await prisma.motorista.update({
          where: { ...where, AND: [{ email: motorista.email }] },
          data: { email, tipoMotorista: tipo, statusMotorista: false },
        });
      } catch (erro) {
        if (erro instanceof Prisma.PrismaClientKnownRequestError) {
          if (erro.code === "P2002") throw new Error("O e-mail original já está em uso por outro motorista.");
          if (erro.code === "P2025") throw new Error("O cadastro mudou. Atualize a lista e tente novamente.");
        }
        throw erro;
      }
    },

    async ativarMotorista(_: unknown, { id }: { id: string }, contexto: ContextoMotorista) {
      const operadoraId = await operadoraDaSessao(contexto);
      try {
        return await prisma.motorista.update({
          where: {
            id: idDoMotorista(id),
            operadoraId,
            statusMotorista: false,
            OR: [{ tipoMotorista: null }, { tipoMotorista: { not: "Excluido" } }],
          },
          data: { statusMotorista: true },
        });
      } catch (erro) {
        if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2025") {
          throw new Error("Motorista inativo não encontrado nesta operadora.");
        }
        throw erro;
      }
    },
    createMotorista: async (_: any, args: any) => {
      const {
        nome,
        email,
        fotoMotorista,
        cpf,
        cnh,
        vCnh,
        tipoMotorista,
        operadoraId,
      } = args.input;

      return await prisma.motorista.create({
        data: {
          nome,
          email: email.toLowerCase().trim(),
          fotoMotorista,
          cpf,
          cnh,
          vCnh: new Date(vCnh),
          tipoMotorista,
          operadoraId: parseInt(operadoraId),
        },
      });
    },

    updateMotorista: async (_: any, args: any) => {
      const { vCnh, operadoraId } = args.input;

      return prisma.motorista.update({
        where: { id: parseInt(args.id) },
        data: {
          ...args.input,
          vCnh: vCnh ? new Date(vCnh) : undefined,
          operadoraId: operadoraId ? parseInt(operadoraId) : undefined,
        },
      });
    },

    deleteMotorista: async (_: any, id: string, email: string) => {
      return prisma.motorista.update({
        where: { id: parseInt(id) },
        data: {
          tipoMotorista: "Excluido",
          statusMotorista: false,
          email,
        },
      });
    },

    loginMotorista: async (
      _: any,
      { email, senha }: { email: string; senha: string },
      { req }: ContextoMotorista,
    ) => {
      validarVersaoMotorista(req);
      const motorista = await prisma.motorista.findUnique({
        where: { email },
        include: { operadora: { select: { statusOperadora: true } } },
      });

      if (!motorista || motorista.tipoMotorista === "Excluido") {
        throw new Error("Email ou senha inválidos.");
      }

      const isValid = motorista.senha === senha;
      if (!isValid) {
        throw new Error("Email ou senha inválidos.");
      }
      if (!motorista.operadora?.statusOperadora || !motorista.operadoraId) {
        throw new Error("Operadora desativada. Entre em contato com o administrador.");
      }
      if (!motorista.statusMotorista) {
        throw new Error("Motorista bloqueado. Fale com sua operadora.");
      }

      // Gera token
      const token = jwt.sign(
        {
          motoristaId: motorista.id.toString(),
          operadoraId: motorista.operadoraId?.toString(),
          versaoAcesso: versaoAcessoMotorista,
        },
        JWT_SECRET,
      );

      return { token };
    },
  },
};
