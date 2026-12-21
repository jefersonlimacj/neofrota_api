"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.modeloRotaResolvers = void 0;
const client_1 = require("@prisma/client");
const prisma_1 = require("../../prisma");
const admin_usuarios_resolvers_1 = require("../admin_usuario/admin_usuarios.resolvers");
const camposMonetarios = [
    "valorViagem",
    "valorViagemRepasse",
    "valorHoraParada",
    "valorHoraParadaRepasse",
    "valorDeslocamento",
    "valorDeslocamentoRepasse",
];
const categorias = Object.values(client_1.CategoriasCarros);
function normalizarValores(linha, valores) {
    if (valores.length !== categorias.length || categorias.some((categoria) => valores.filter((valor) => valor.categoria === categoria).length !== 1)) {
        throw new Error(`Linha ${linha}: informe um conjunto de valores para cada uma das seis categorias.`);
    }
    return valores.map((valor) => {
        const { categoria, pedagioId } = valor;
        const monetarios = Object.fromEntries(camposMonetarios.map((campo) => {
            const quantia = valor[campo] ?? 0;
            if (!/^-?\d{1,8}(?:\.\d{1,2})?$/.test(String(quantia))) {
                throw new Error(`Linha ${linha}, ${categoria}: valor inválido em ${campo}.`);
            }
            return [campo, quantia];
        }));
        if (pedagioId != null && (!/^[1-9]\d*$/.test(pedagioId) || Number(pedagioId) > 2147483647)) {
            throw new Error(`Linha ${linha}, ${categoria}: ID de pedágio inválido.`);
        }
        return { ...monetarios, categoria, valorPedagio: pedagioId == null ? null : Number(pedagioId) };
    });
}
async function criarRotaComCategorias(tx, data, valores) {
    const rota = await tx.rota.create({ data });
    await tx.rotaValor.createMany({
        data: (valores ?? categorias.map((categoria) => ({
            categoria,
            valorViagem: 0,
            valorViagemRepasse: 0,
            valorHoraParada: 0,
            valorHoraParadaRepasse: 0,
            valorDeslocamento: 0,
            valorDeslocamentoRepasse: 0,
            valorPedagio: null,
        }))).map((valor) => ({
            ...valor,
            rotaId: rota.id,
            empresaClienteId: rota.empresaClienteId,
            operadoraId: rota.operadoraId,
        })),
    });
    return rota;
}
exports.modeloRotaResolvers = {
    Query: {
        rotas: () => prisma_1.prisma.rota.findMany(),
        rota: (_, { id }) => prisma_1.prisma.rota.findUnique({ where: { id: Number(id) } }),
        rotaEmpresaClienteId: (_, { id }) => prisma_1.prisma.rota.findMany({ where: { empresaClienteId: Number(id) } }),
    },
    Rota: {
        operadoraId: (obj) => prisma_1.prisma.operadora.findUnique({ where: { id: obj.operadoraId } }),
        empresaClienteId: (obj) => {
            if (!obj.empresaClienteId)
                return null;
            return prisma_1.prisma.empresaCliente.findUnique({
                where: { id: obj.empresaClienteId },
            });
        },
        rotaValor: (obj) => prisma_1.prisma.rotaValor.findMany({ where: { rotaId: obj.id } }),
    },
    Mutation: {
        importarRotas: async (_, { empresaId, linhas }, { req }) => {
            const adminId = (0, admin_usuarios_resolvers_1.obterAdminId)(req.headers.authorization);
            if (!/^[1-9]\d{0,18}$/.test(empresaId) || BigInt(empresaId) > 9223372036854775807n) {
                throw new Error("Empresa inválida.");
            }
            if (!linhas.length || linhas.length > 500) {
                throw new Error("O CSV deve conter de 1 a 500 rotas.");
            }
            const ids = new Set();
            const registros = linhas.map(({ linha, id, origem, destino, tributacao, rotaValores }) => {
                if (!origem.trim() || !destino.trim()) {
                    throw new Error(`Linha ${linha}: preencha origem e destino.`);
                }
                const rotaId = id == null ? null : Number(id);
                if (id != null && (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647)) {
                    throw new Error(`Linha ${linha}: ID inválido.`);
                }
                if (rotaId !== null) {
                    if (ids.has(rotaId))
                        throw new Error(`Linha ${linha}: ID ${rotaId} repetido.`);
                    ids.add(rotaId);
                }
                return {
                    linha,
                    rotaId,
                    data: { origem, destino, tributacao: tributacao || null },
                    valores: normalizarValores(linha, rotaValores),
                };
            });
            return prisma_1.prisma.$transaction(async (tx) => {
                const admin = await tx.adminUsuario.findUnique({
                    where: { id: adminId },
                    select: { operadoraId: true, statusAdminOperadora: true, funcao: true },
                });
                if (admin?.funcao !== "Master") {
                    throw new Error("A importação de rotas é exclusiva para usuários Master.");
                }
                if (!admin?.operadoraId || admin.statusAdminOperadora === false) {
                    throw new Error("Operadora indisponível para esta sessão.");
                }
                const empresa = await tx.empresaCliente.findFirst({
                    where: { id: BigInt(empresaId), operadoraId: admin.operadoraId },
                    select: { id: true },
                });
                if (!empresa)
                    throw new Error("Empresa indisponível para esta operadora.");
                const escopo = { empresaClienteId: empresa.id, operadoraId: admin.operadoraId };
                const existentes = new Set((await tx.rota.findMany({
                    where: { ...escopo, id: { in: [...ids] } },
                    select: { id: true },
                })).map(({ id }) => id));
                const invalidas = registros.filter(({ rotaId }) => rotaId !== null && !existentes.has(rotaId));
                if (invalidas.length) {
                    throw new Error(invalidas.map(({ linha, rotaId }) => `Linha ${linha}: rota ${rotaId} não encontrada nesta empresa.`).join("\n"));
                }
                const pedagios = registros.flatMap(({ valores, linha }) => valores.filter(({ valorPedagio }) => valorPedagio !== null).map((valor) => ({ ...valor, linha })));
                if (pedagios.length) {
                    const idsPedagio = [...new Set(pedagios.map(({ valorPedagio }) => valorPedagio))];
                    const validos = new Set((await tx.pedagio.findMany({
                        where: { id: { in: idsPedagio }, operadoraId: escopo.operadoraId },
                        select: { id: true },
                    })).map(({ id }) => id));
                    const invalido = pedagios.find(({ valorPedagio }) => !validos.has(valorPedagio));
                    if (invalido) {
                        throw new Error(`Linha ${invalido.linha}, ${invalido.categoria}: pedágio não encontrado nesta operadora.`);
                    }
                }
                for (const { rotaId, data, valores } of registros) {
                    if (rotaId === null) {
                        await criarRotaComCategorias(tx, { ...data, ...escopo }, valores);
                        continue;
                    }
                    await tx.rota.update({ where: { id: rotaId, ...escopo }, data });
                    await Promise.all(valores.map(({ categoria, ...quantias }) => tx.rotaValor.upsert({
                        where: { rotaId_categoria: { rotaId, categoria } },
                        create: { rotaId, categoria, ...escopo, ...quantias },
                        update: { ...escopo, ...quantias },
                    })));
                }
                return { criadas: registros.length - ids.size, atualizadas: ids.size };
            }, { timeout: 30000 });
        },
        createRota: async (_, { input }) => {
            const data = {
                origem: input.origem,
                destino: input.destino,
                tributacao: input.tributacao,
                operadoraId: BigInt(input.operadoraId),
                empresaClienteId: input.empresaClienteId
                    ? BigInt(input.empresaClienteId)
                    : null,
            };
            const novaRota = await prisma_1.prisma.$transaction((tx) => criarRotaComCategorias(tx, data));
            return await prisma_1.prisma.rota.findUnique({
                where: { id: novaRota.id },
                include: {
                    rotaValor: true,
                    vouchers: true,
                    operadora: true,
                    empresaCliente: true,
                },
            });
        },
        updateRotaComValores: async (_, { input }) => {
            const { id, rotaValores, ...rotaData } = input;
            const rotaId = Number(id);
            return await prisma_1.prisma.$transaction(async (tx) => {
                await tx.rota.update({
                    where: { id: rotaId },
                    data: {
                        origem: rotaData.origem,
                        destino: rotaData.destino,
                        tributacao: rotaData.tributacao,
                        empresaClienteId: rotaData.empresaClienteId
                            ? BigInt(rotaData.empresaClienteId)
                            : null,
                    },
                });
                await Promise.all((rotaValores ?? []).map((rv) => tx.rotaValor.upsert({
                    where: {
                        rotaId_categoria: {
                            rotaId,
                            categoria: rv.categoria,
                        },
                    },
                    create: {
                        rotaId,
                        categoria: rv.categoria,
                        empresaClienteId: rotaData.empresaClienteId
                            ? BigInt(rotaData.empresaClienteId)
                            : null,
                        operadoraId: BigInt(rotaData.operadoraId),
                        valorViagem: rv.valorViagem ?? 0,
                        valorViagemRepasse: rv.valorViagemRepasse ?? 0,
                        valorHoraParada: rv.valorHoraParada ?? 0,
                        valorHoraParadaRepasse: rv.valorHoraParadaRepasse ?? 0,
                        valorDeslocamento: rv.valorDeslocamento ?? 0,
                        valorDeslocamentoRepasse: rv.valorDeslocamentoRepasse ?? 0,
                        valorPedagio: rv.valorPedagio ?? null,
                    },
                    update: {
                        valorViagem: rv.valorViagem ?? 0,
                        valorViagemRepasse: rv.valorViagemRepasse ?? 0,
                        valorHoraParada: rv.valorHoraParada ?? 0,
                        valorHoraParadaRepasse: rv.valorHoraParadaRepasse ?? 0,
                        valorDeslocamento: rv.valorDeslocamento ?? 0,
                        valorDeslocamentoRepasse: rv.valorDeslocamentoRepasse ?? 0,
                        valorPedagio: rv.valorPedagio ?? null,
                    },
                })));
                // 3) Retorna tudo atualizado
                return tx.rota.findUnique({
                    where: { id: rotaId },
                    include: {
                        rotaValor: true,
                        vouchers: true,
                        operadora: true,
                        empresaCliente: true,
                    },
                });
            });
        },
        updateRota: (_, { id, data }) => prisma_1.prisma.rota.update({ where: { id: Number(id) }, data }),
        deleteRota: (_, { id }) => prisma_1.prisma.rota.delete({ where: { id: Number(id) } }),
    },
};
