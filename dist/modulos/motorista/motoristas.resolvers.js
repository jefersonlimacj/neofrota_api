"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.motoristaResolvers = void 0;
const client_1 = require("@prisma/client");
const prisma_1 = require("../../prisma");
const admin_usuarios_resolvers_1 = require("../admin_usuario/admin_usuarios.resolvers");
const controleMotoristas_1 = require("./controleMotoristas");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const acessoFinanceiro_1 = require("./acessoFinanceiro");
const versaoApp_1 = require("./versaoApp");
const JWT_SECRET = "MINHA_CHAVE_SECRETA_SUPER_SECRETA";
async function operadoraDaSessao({ req }) {
    const id = (0, admin_usuarios_resolvers_1.obterAdminId)(req.headers.authorization, "Entre novamente para gerenciar motoristas.");
    const admin = await prisma_1.prisma.adminUsuario.findUnique({
        where: { id },
        select: { operadoraId: true, statusAdminOperadora: true },
    });
    if (!admin?.operadoraId || admin.statusAdminOperadora === false) {
        throw new Error("Esta sessão não tem acesso à gestão de motoristas.");
    }
    return admin.operadoraId;
}
function idDoMotorista(id) {
    if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n) {
        throw new Error("Motorista inválido.");
    }
    return BigInt(id);
}
exports.motoristaResolvers = {
    Query: {
        politicaAppMotorista: versaoApp_1.politicaAppMotorista,
        appStoreIdAtualizacaoObrigatoria: (_, _args, { req }) => (0, versaoApp_1.atualizacaoObrigatoriaIOS)(req),
        sessaoMotorista: (_, _args, { req }) => (0, acessoFinanceiro_1.sessaoMotorista)(req),
        async motoristasParaControle(_, { filtro }, contexto) {
            return (0, controleMotoristas_1.listarMotoristasParaControle)(await operadoraDaSessao(contexto), filtro);
        },
        motoristas() {
            return prisma_1.prisma.motorista.findMany();
        },
        motorista(_, args) {
            return prisma_1.prisma.motorista.findUnique({
                where: { id: Number(args.id) },
            });
        },
        motoristasAgregados(_, { operadoraId }) {
            return prisma_1.prisma.motorista.findMany({
                where: { tipoMotorista: "Agregado", operadoraId: Number(operadoraId) },
            });
        },
        motoristasOperadora(_, args) {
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
            }
            else {
                orderByClause = {
                    nome: "asc",
                };
            }
            return prisma_1.prisma.motorista.findMany({
                where: { operadoraId: Number(args.id) },
                orderBy: orderByClause,
                include: { carro: { select: { placa: true } } },
            });
        },
    },
    Motorista: {
        id: (obj) => String(obj.id),
        veiculosControle: (motorista) => motorista.veiculosControle ?? [],
        placasVinculadas: async (motorista) => {
            const carros = motorista.carro ?? await prisma_1.prisma.carro.findMany({
                where: { motoristaId: motorista.id },
                select: { placa: true },
            });
            return carros.map(({ placa }) => placa);
        },
        operadoraId: (obj) => {
            if (!obj.operadoraId)
                return null;
            return prisma_1.prisma.operadora.findUnique({
                where: { id: obj.operadoraId },
            });
        },
        vCnh: (obj) => {
            if (!obj.vCnh)
                return null;
            return new Date(obj.vCnh);
        },
        statusCnh: (parent) => {
            if (!parent.vCnh) {
                return false;
            }
            const hoje = new Date();
            const dataVencimento = new Date(parent.vCnh);
            const dataGatilho = new Date(dataVencimento);
            dataGatilho.setDate(dataVencimento.getDate() - 1);
            return hoje < dataGatilho;
        },
        statusMotorista: (parent) => {
            return parent.statusMotorista;
        },
        dataCriacao: (parent) => {
            return parent.dataCriacao
                ? new Date(parent.dataCriacao).toISOString()
                : null;
        },
    },
    Mutation: {
        async restaurarMotorista(_, { id, tipo }, contexto) {
            const operadoraId = await operadoraDaSessao(contexto);
            const where = { id: idDoMotorista(id), operadoraId, tipoMotorista: "Excluido" };
            const motorista = await prisma_1.prisma.motorista.findFirst({ where, select: { email: true } });
            if (!motorista)
                throw new Error("Motorista excluído não encontrado nesta operadora.");
            const email = motorista.email?.replace(/^(?:\(deletado\))+/i, "") || null;
            try {
                return await prisma_1.prisma.motorista.update({
                    where: { ...where, AND: [{ email: motorista.email }] },
                    data: { email, tipoMotorista: tipo, statusMotorista: false },
                });
            }
            catch (erro) {
                if (erro instanceof client_1.Prisma.PrismaClientKnownRequestError) {
                    if (erro.code === "P2002")
                        throw new Error("O e-mail original já está em uso por outro motorista.");
                    if (erro.code === "P2025")
                        throw new Error("O cadastro mudou. Atualize a lista e tente novamente.");
                }
                throw erro;
            }
        },
        async ativarMotorista(_, { id }, contexto) {
            const operadoraId = await operadoraDaSessao(contexto);
            try {
                return await prisma_1.prisma.motorista.update({
                    where: {
                        id: idDoMotorista(id),
                        operadoraId,
                        statusMotorista: false,
                        OR: [{ tipoMotorista: null }, { tipoMotorista: { not: "Excluido" } }],
                    },
                    data: { statusMotorista: true },
                });
            }
            catch (erro) {
                if (erro instanceof client_1.Prisma.PrismaClientKnownRequestError && erro.code === "P2025") {
                    throw new Error("Motorista inativo não encontrado nesta operadora.");
                }
                throw erro;
            }
        },
        createMotorista: async (_, args) => {
            const { nome, email, fotoMotorista, cpf, cnh, vCnh, tipoMotorista, operadoraId, } = args.input;
            return await prisma_1.prisma.motorista.create({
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
        updateMotorista: async (_, args) => {
            const { vCnh, operadoraId } = args.input;
            return prisma_1.prisma.motorista.update({
                where: { id: parseInt(args.id) },
                data: {
                    ...args.input,
                    vCnh: vCnh ? new Date(vCnh) : undefined,
                    operadoraId: operadoraId ? parseInt(operadoraId) : undefined,
                },
            });
        },
        deleteMotorista: async (_, id, email) => {
            return prisma_1.prisma.motorista.update({
                where: { id: parseInt(id) },
                data: {
                    tipoMotorista: "Excluido",
                    statusMotorista: false,
                    email,
                },
            });
        },
        loginMotorista: async (_, { email, senha }, { req }) => {
            (0, versaoApp_1.validarVersaoMotorista)(req);
            const motorista = await prisma_1.prisma.motorista.findUnique({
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
            const token = jsonwebtoken_1.default.sign({
                motoristaId: motorista.id.toString(),
                operadoraId: motorista.operadoraId?.toString(),
                versaoAcesso: admin_usuarios_resolvers_1.versaoAcessoMotorista,
            }, JWT_SECRET);
            return { token };
        },
    },
};
