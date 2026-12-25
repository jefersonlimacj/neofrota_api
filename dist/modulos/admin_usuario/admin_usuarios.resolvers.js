"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminUsuarioResolvers = exports.versaoAcessoMotorista = void 0;
exports.lerSessao = lerSessao;
exports.obterAdminId = obterAdminId;
const prisma_1 = require("../../prisma");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
// import bcrypt from "bcryptjs";
const JWT_SECRET = "MINHA_CHAVE_SECRETA_SUPER_SECRETA";
exports.versaoAcessoMotorista = 1;
function lerSessao(authorization) {
    try {
        const token = authorization?.match(/^Bearer (\S+)$/i)?.[1];
        const sessao = token && jsonwebtoken_1.default.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
        if (sessao && typeof sessao !== "string") {
            if (sessao.motoristaId && sessao.versaoAcesso !== exports.versaoAcessoMotorista)
                return;
            return sessao;
        }
    }
    catch {
        // Token inválido ou expirado.
    }
}
function obterAdminId(authorization, mensagem = "Entre novamente para importar o CSV.") {
    const sessao = lerSessao(authorization);
    if (sessao && /^[1-9]\d{0,18}$/.test(sessao.adminUsuarioId)) {
        const id = BigInt(sessao.adminUsuarioId);
        if (id <= 9223372036854775807n)
            return id;
    }
    throw new Error(mensagem);
}
exports.adminUsuarioResolvers = {
    Query: {
        adminUsuarios() {
            return prisma_1.prisma.adminUsuario.findMany();
        },
        adminUsuario: async (_, { id }) => {
            const adm = await prisma_1.prisma.adminUsuario.findUnique({
                where: { id: parseInt(id) },
            });
            return adm;
        },
        adminUsuariosByOperadora(_, args) {
            return prisma_1.prisma.adminUsuario.findMany({
                where: { operadoraId: parseInt(args.operadoraId) },
                orderBy: { nome: "asc" },
            });
        },
    },
    AdminUsuario: {
        id: (parent) => String(parent.id),
        operadora: (parent) => {
            if (!parent.operadoraId)
                return null;
            return prisma_1.prisma.operadora.findUnique({
                where: { id: parent.operadoraId },
            });
        },
        dataCriacao: (parent) => {
            return parent.dataCriacao
                ? new Date(parent.dataCriacao).toISOString()
                : null;
        },
    },
    Mutation: {
        createAdminUsuario: async (_, { data }) => {
            return prisma_1.prisma.adminUsuario.create({
                data: {
                    ...data,
                    operadoraId: data.operadoraId ? parseInt(data.operadoraId) : null,
                },
            });
        },
        updateAdminUsuario: async (_, { id, data }) => {
            return prisma_1.prisma.adminUsuario.update({
                where: { id: parseInt(id) },
                data: {
                    ...data,
                    operadoraId: data.operadoraId ? parseInt(data.operadoraId) : null,
                },
            });
        },
        deleteAdminUsuario: async (_, { id }) => {
            return prisma_1.prisma.adminUsuario.delete({
                where: { id: parseInt(id) },
            });
        },
        login: async (_, { email, senha }) => {
            const adminUsuario = await prisma_1.prisma.adminUsuario.findUnique({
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
            const token = jsonwebtoken_1.default.sign({
                adminUsuarioId: adminUsuario.id.toString(),
                operadoraId: adminUsuario.operadoraId?.toString(),
                role: adminUsuario.funcao,
            }, JWT_SECRET, { expiresIn: "18h" });
            return {
                token,
                adminUsuario,
            };
        },
    },
    AuthPayload: {
        adminUsuario: (parent) => ({
            ...parent.adminUsuario,
            id: String(parent.adminUsuario.id),
        }),
    },
};
