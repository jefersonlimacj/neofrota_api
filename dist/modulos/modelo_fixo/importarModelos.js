"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.importarModelos = importarModelos;
const prisma_1 = require("../../prisma");
const admin_usuarios_resolvers_1 = require("../admin_usuario/admin_usuarios.resolvers");
const camposMonetarios = [
    "valorViagem", "valorViagemRepasse", "valorHoraParada", "valorHoraParadaRepasse",
    "valorDeslocamento", "valorDeslocamentoRepasse",
];
const dias = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
function idVinculo(valor, campo, falhar) {
    if (!/^[1-9]\d{0,18}$/.test(valor) || BigInt(valor) > 9223372036854775807n) {
        falhar(`${campo} inválido.`);
    }
    return BigInt(valor);
}
function prepararLinhas(linhas, natureza) {
    const ids = new Set();
    return linhas.map((item) => {
        const falhar = (mensagem) => {
            throw new Error(`Linha ${item.linha}: ${mensagem}`);
        };
        const id = item.id ?? null;
        if (id !== null) {
            if (id <= 0 || ids.has(id))
                falhar(`ID de modelo ${id} inválido ou repetido.`);
            ids.add(id);
        }
        if (!item.nomeModelo.trim())
            falhar("informe o código do roteiro.");
        const valores = Object.fromEntries(camposMonetarios.map((campo) => {
            const valor = item[campo] ?? (campo === "valorViagem" || campo === "valorViagemRepasse" ? 0 : null);
            if (valor !== null && !/^-?\d{1,8}(?:\.\d{1,2})?$/.test(String(valor))) {
                falhar(`${campo} inválido.`);
            }
            return [campo, valor];
        }));
        if (item.valorPedagio != null && item.valorPedagio <= 0)
            falhar("ID de pedágio inválido.");
        const passageiros = item.passageirosIds.map((valor) => idVinculo(valor, "ID de passageiro", falhar));
        if (new Set(passageiros).size !== passageiros.length)
            falhar("há IDs de passageiros repetidos.");
        const configuracoes = (item.configuracoes ?? []).map(({ motoristaId, ...config }) => {
            if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(config.horario) ||
                !config.origem.trim() || !config.destino.trim() || config.carroId <= 0 ||
                !dias.some((dia) => config[dia])) {
                falhar(`preencha horário (HH:mm), trajeto, veículo e dias de ${config.tipo}.`);
            }
            return { ...config, motoristaId: idVinculo(motoristaId, "ID de motorista", falhar) };
        });
        if (natureza === "Fixo" && (!configuracoes.length ||
            new Set(configuracoes.map(({ tipo }) => tipo)).size !== configuracoes.length)) {
            falhar("informe uma configuração de Entrada, Saída ou ambas, sem repetir o tipo.");
        }
        const origem = item.origem ?? "";
        const destino = item.destino ?? "";
        if (natureza === "Turno" && (!origem.trim() || !destino.trim() || configuracoes.length)) {
            falhar("informe origem e destino do turno.");
        }
        if ((item.observacao?.length ?? 0) > 255)
            falhar("a observação deve ter até 255 caracteres.");
        return {
            id, falhar, passageiros, configuracoes, origem, destino, observacao: item.observacao || null,
            dados: {
                ...valores,
                nomeModelo: item.nomeModelo,
                ativo: item.ativo,
                tributacao: item.tributacao ?? null,
                empresaClienteId: idVinculo(item.empresaClienteId, "ID de cliente", falhar),
                unidadeClienteId: idVinculo(item.unidadeClienteId, "ID de unidade", falhar),
                valorPedagio: item.valorPedagio ?? null,
            },
        };
    });
}
const unicos = (itens) => [...new Set(itens)];
async function validarVinculos(tx, operadoraId, natureza, linhas) {
    const idsModelos = linhas.flatMap(({ id }) => id === null ? [] : [id]);
    const configs = linhas.flatMap(({ configuracoes }) => configuracoes);
    const filtroModelos = { where: { operadoraId, id: { in: idsModelos } }, select: { id: true } };
    const [modelos, unidades, passageiros, pedagios, motoristas, carros] = await Promise.all([
        natureza === "Fixo" ? tx.modeloVoucherFixo.findMany(filtroModelos) : tx.modeloVoucherTurno.findMany(filtroModelos),
        tx.unidadeEmpresaCliente.findMany({
            where: { id: { in: unicos(linhas.map(({ dados }) => dados.unidadeClienteId)) }, empresaCliente: { operadoraId } },
            select: { id: true, empresaClienteId: true },
        }),
        tx.passageiro.findMany({
            where: { id: { in: unicos(linhas.flatMap((linha) => linha.passageiros)) }, empresaCliente: { operadoraId } },
            select: { id: true, empresaClienteId: true },
        }),
        tx.pedagio.findMany({
            where: { operadoraId, id: { in: unicos(linhas.flatMap(({ dados }) => dados.valorPedagio === null ? [] : [dados.valorPedagio])) } },
            select: { id: true },
        }),
        tx.motorista.findMany({
            where: { operadoraId, id: { in: unicos(configs.map(({ motoristaId }) => motoristaId)) } },
            select: { id: true },
        }),
        tx.carro.findMany({
            where: { id: { in: unicos(configs.map(({ carroId }) => carroId)) }, OR: [{ operadoraId }, { operadoraId: null, motorista: { operadoraId } }] },
            select: { id: true },
        }),
    ]);
    const ids = new Set(modelos.map(({ id }) => id));
    const unidadeEmpresa = new Map(unidades.map(({ id, empresaClienteId }) => [id, empresaClienteId]));
    const passageiroEmpresa = new Map(passageiros.map(({ id, empresaClienteId }) => [id, empresaClienteId]));
    const idsPedagio = new Set(pedagios.map(({ id }) => id));
    const idsMotorista = new Set(motoristas.map(({ id }) => id));
    const idsCarro = new Set(carros.map(({ id }) => id));
    for (const { id, dados, falhar, passageiros: idsPassageiros, configuracoes } of linhas) {
        if (id !== null && !ids.has(id))
            falhar(`modelo ${id} indisponível nesta operadora.`);
        if (unidadeEmpresa.get(dados.unidadeClienteId) !== dados.empresaClienteId) {
            falhar("cliente e unidade não correspondem ou estão fora da operadora.");
        }
        const passageiro = idsPassageiros.find((id) => passageiroEmpresa.get(id) !== dados.empresaClienteId);
        if (passageiro !== undefined)
            falhar(`passageiro ${passageiro} não pertence ao cliente.`);
        if (dados.valorPedagio !== null && !idsPedagio.has(dados.valorPedagio))
            falhar("pedágio indisponível nesta operadora.");
        for (const config of configuracoes) {
            if (!idsMotorista.has(config.motoristaId) || !idsCarro.has(config.carroId)) {
                falhar(`motorista ou veículo de ${config.tipo} indisponível nesta operadora.`);
            }
        }
    }
}
async function importarModelos(_, { natureza, linhas }, { req }) {
    const adminId = (0, admin_usuarios_resolvers_1.obterAdminId)(req.headers.authorization);
    if (!linhas.length || linhas.length > 500)
        throw new Error("O CSV deve conter de 1 a 500 modelos.");
    return prisma_1.prisma.$transaction(async (tx) => {
        const admin = await tx.adminUsuario.findUnique({
            where: { id: adminId },
            select: { funcao: true, operadoraId: true, statusAdminOperadora: true },
        });
        if (admin?.funcao !== "Master" || admin.statusAdminOperadora === false || !admin.operadoraId) {
            throw new Error("A importação de modelos é exclusiva para usuários Master ativos.");
        }
        const operadoraId = admin.operadoraId;
        const registros = prepararLinhas(linhas, natureza);
        await validarVinculos(tx, operadoraId, natureza, registros);
        for (const { id, dados, configuracoes, passageiros, origem, destino, observacao } of registros) {
            const vinculos = passageiros.map((passageiroId) => ({ passageiroId }));
            if (natureza === "Fixo") {
                if (id === null) {
                    await tx.modeloVoucherFixo.create({ data: {
                            ...dados, operadoraId, adminUsuarioId: adminId,
                            configuracoes: { create: configuracoes },
                            passageirosFixos: { create: vinculos },
                        } });
                }
                else {
                    await tx.modeloVoucherFixo.update({ where: { id, operadoraId }, data: {
                            ...dados,
                            configuracoes: {
                                deleteMany: { tipo: { notIn: configuracoes.map(({ tipo }) => tipo) } },
                                upsert: configuracoes.map((config) => ({
                                    where: { modeloFixoId_tipo: { modeloFixoId: id, tipo: config.tipo } },
                                    create: config,
                                    update: config,
                                })),
                            },
                            passageirosFixos: { deleteMany: {}, create: vinculos },
                        } });
                }
            }
            else {
                const dadosTurno = { ...dados, origem, destino, observacao };
                if (id === null) {
                    await tx.modeloVoucherTurno.create({ data: {
                            ...dadosTurno, operadoraId, adminUsuarioId: adminId,
                            passageirosTurno: { create: vinculos },
                        } });
                }
                else {
                    await tx.modeloVoucherTurno.update({ where: { id, operadoraId }, data: {
                            ...dadosTurno,
                            passageirosTurno: { deleteMany: {}, create: vinculos },
                        } });
                }
            }
        }
        const criadas = registros.filter(({ id }) => id === null).length;
        return { criadas, atualizadas: registros.length - criadas };
    }, { timeout: 30000 });
}
