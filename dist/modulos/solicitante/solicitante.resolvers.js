"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.solicitanteResolvers = void 0;
const prisma_1 = require("../../prisma");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
// import bcrypt from "bcryptjs";
const JWT_SECRET = "MINHA_CHAVE_SECRETA_SUPER_SECRETA";
exports.solicitanteResolvers = {
    Query: {
        solicitantes: () => prisma_1.prisma.solicitante.findMany(),
        solicitanteId: (parent, args) => prisma_1.prisma.solicitante.findUnique({ where: { id: Number(args.id) } }),
        solicitantesEmpresaClienteId: (parent, args) => prisma_1.prisma.solicitante.findMany({
            where: { empresaClienteId: Number(args.id) },
            orderBy: { nome: "asc" },
        }),
    },
    Solicitante: {
        id: (parent) => String(parent.id),
        operadoraId: (parent) => {
            if (!parent.operadoraId)
                return null;
            return prisma_1.prisma.operadora.findUnique({ where: { id: parent.operadoraId } });
        },
        empresaClienteId: (parent) => prisma_1.prisma.empresaCliente.findUnique({
            where: { id: parent.empresaClienteId },
        }),
    },
    Mutation: {
        createSolicitante: (_parent, args) => prisma_1.prisma.solicitante.create({ data: args.input }),
        updateSolicitante: (_parent, args) => prisma_1.prisma.solicitante.update({
            where: { id: Number(args.id) },
            data: args.input,
        }),
        deleteSolicitante: (_parent, args) => prisma_1.prisma.solicitante.delete({ where: { id: Number(args.id) } }),
        loginSolicitante: async (_, { email, senha }) => {
            const solicitante = await prisma_1.prisma.solicitante.findUnique({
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
            const token = jsonwebtoken_1.default.sign({
                solicitanteId: solicitante.id.toString(),
                empresaClienteId: solicitante.empresaClienteId.toString(),
                operadoraId: solicitante.operadoraId?.toString(),
                role: solicitante.funcao,
            }, JWT_SECRET, { expiresIn: "18h" });
            return {
                token,
                solicitante,
            };
        },
    },
    AuthPayloadSolicitante: {
        solicitante: (parent) => ({
            ...parent.solicitante,
            id: String(parent.solicitante.id),
        }),
    },
};
