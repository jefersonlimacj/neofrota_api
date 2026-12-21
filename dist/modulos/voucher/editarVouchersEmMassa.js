"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.combinarProgramacao = combinarProgramacao;
exports.editarVouchersEmMassa = editarVouchersEmMassa;
const prisma_1 = require("../../prisma");
const admin_usuarios_resolvers_1 = require("../admin_usuario/admin_usuarios.resolvers");
const historicoVoucher_1 = require("./historicoVoucher");
const motoristaOperacional_1 = require("../motorista/motoristaOperacional");
const valores = [
    "valorViagem", "valorViagemRepasse", "valorDeslocamento", "valorDeslocamentoRepasse",
    "valorHoraParada", "valorHoraParadaRepasse", "valorEstacionamento", "valorPedagio",
];
function id(valor) {
    if (!/^[1-9]\d{0,18}$/.test(valor) || BigInt(valor) > 9223372036854775807n)
        throw new Error("Identificador inválido.");
    return BigInt(valor);
}
function inteiro(valor) {
    const n = Number(id(valor));
    if (n > 2147483647)
        throw new Error("Identificador inválido.");
    return n;
}
function combinarProgramacao(anterior, data, hora) {
    // O relatório exibe a data e o horário pelos componentes UTC, sem conversão de fuso.
    const iso = anterior.toISOString();
    const dia = data ?? iso.slice(0, 10);
    const horario = hora ?? iso.slice(11, 16);
    const novo = new Date(dia + "T" + horario + iso.slice(16));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(horario)
        || !Number.isFinite(novo.getTime()) || novo.toISOString().slice(0, 10) !== dia)
        throw new Error("Data ou horário inválido.");
    return novo;
}
async function editarVouchersEmMassa(_, { input }, { req }) {
    const adminId = (0, admin_usuarios_resolvers_1.obterAdminId)(req.headers.authorization, "Entre novamente para editar os vouchers.");
    const ids = [...new Set(input.ids.map(inteiro))];
    if (!ids.length)
        throw new Error("Selecione pelo menos um voucher.");
    if (Object.values(input).some(v => v === null) || Object.keys(input).length <= 1)
        throw new Error("Informe apenas os campos que deseja alterar.");
    const dados = {};
    for (const campo of valores) {
        const valor = input[campo];
        if (valor === undefined)
            continue;
        if (Math.abs(valor) >= 1e8 || Number(valor.toFixed(2)) !== valor)
            throw new Error("Confira os valores monetários. Use até duas casas decimais.");
        dados[campo] = valor;
    }
    if (input.qntTempoParado !== undefined) {
        if (input.qntTempoParado < 0)
            throw new Error("Tempo parado inválido.");
        dados.qntTempoParado = input.qntTempoParado;
    }
    if (input.observacao !== undefined)
        dados.observacao = input.observacao;
    if (input.status)
        dados.status = input.status;
    if (input.tipoCorrida)
        dados.tipoCorrida = input.tipoCorrida;
    if (input.natureza)
        dados.natureza = input.natureza;
    for (const campo of ["origem", "destino"]) {
        const inverso = input[campo === "origem" ? "origemSaida" : "destinoSaida"];
        if ((input[campo] !== undefined && !input[campo].trim()) ||
            (inverso !== undefined && (!inverso.trim() || !input[campo] || input.tipoCorrida)))
            throw new Error("Confira a origem e o destino.");
    }
    const empresa = input.empresaClienteId !== undefined ? id(input.empresaClienteId) : undefined;
    const unidade = input.unidadeClienteId !== undefined ? id(input.unidadeClienteId) : undefined;
    const solicitante = input.solicitanteId !== undefined ? id(input.solicitanteId) : undefined;
    const motorista = input.motoristaId !== undefined ? id(input.motoristaId) : undefined;
    const carro = input.carroId !== undefined ? inteiro(input.carroId) : undefined;
    const rota = input.rotaId !== undefined ? inteiro(input.rotaId) : undefined;
    const modelo = input.modeloId !== undefined ? inteiro(input.modeloId) : undefined;
    return prisma_1.prisma.$transaction(async (tx) => {
        const admin = await tx.adminUsuario.findUnique({
            where: { id: adminId },
            select: { nome: true, operadoraId: true, statusAdminOperadora: true, operadora: { select: { statusOperadora: true } } },
        });
        if (!admin?.operadoraId || admin.statusAdminOperadora === false || admin.operadora?.statusOperadora === false)
            throw new Error("Usuário ou operadora indisponível.");
        const operadoraId = admin.operadoraId;
        await (0, historicoVoucher_1.registrarOrigem)(tx, "Edição em massa", req, { id: adminId, operadoraId, perfil: "Operador", nome: admin.nome });
        const vouchers = await tx.voucher.findMany({
            where: { operadoraId, id: { in: ids } },
            select: { id: true, natureza: true, tipoCorrida: true, dataHoraProgramado: true,
                empresaClienteId: true, unidadeClienteId: true, motoristaId: true },
        });
        if (vouchers.length !== ids.length)
            throw new Error("Seleção indisponível. Atualize o relatório.");
        const empresaId = empresa ?? vouchers[0].empresaClienteId;
        const unidadeId = unidade ?? vouchers[0].unidadeClienteId;
        const natureza = input.natureza ?? vouchers[0].natureza;
        if ((unidade || solicitante || modelo || rota) && !empresa && vouchers.some(v => v.empresaClienteId !== empresaId))
            throw new Error("Escolha uma empresa comum para estes vínculos.");
        if (empresa) {
            if (!await tx.empresaCliente.count({ where: { id: empresa, operadoraId } }))
                throw new Error("Empresa inválida para esta operadora.");
            if (vouchers.some(v => v.empresaClienteId !== empresa) && (!unidade || !solicitante))
                throw new Error("Ao trocar a empresa, selecione a unidade e o solicitante da nova empresa.");
            dados.empresaClienteId = empresa;
        }
        if (unidade) {
            if (!await tx.unidadeEmpresaCliente.count({ where: { id: unidade, empresaClienteId: empresaId } }))
                throw new Error("A unidade não pertence à empresa.");
            dados.unidadeClienteId = unidade;
        }
        if (solicitante) {
            if (!await tx.solicitante.count({ where: { id: solicitante, empresaClienteId: empresaId } }))
                throw new Error("O solicitante não pertence à empresa.");
            dados.solicitanteId = solicitante;
        }
        if (motorista) {
            if (!await tx.motorista.count({ where: { id: motorista, operadoraId } }))
                throw new Error("Motorista inválido para esta operadora.");
            await (0, motoristaOperacional_1.validarMotoristasDisponiveis)([motorista], tx);
            dados.motoristaId = motorista;
        }
        if (carro) {
            const motoristaId = motorista ?? vouchers[0].motoristaId;
            if ((!motorista && vouchers.some(v => v.motoristaId !== motoristaId)) ||
                !await tx.carro.count({ where: { id: carro, operadoraId, OR: [{ motoristaId }, { agregadoId: motoristaId }] } }))
                throw new Error("Escolha um veículo vinculado ao motorista.");
            dados.carroId = carro;
        }
        if ((modelo || rota) && !input.natureza && vouchers.some(v => v.natureza !== natureza))
            throw new Error("Escolha uma natureza comum para o trajeto.");
        if (rota) {
            if (natureza !== "Extra" || !await tx.rota.count({ where: { id: rota, operadoraId, empresaClienteId: empresaId } }))
                throw new Error("Rota inválida para a empresa ou a natureza selecionada.");
            dados.rotaId = rota;
        }
        if (modelo) {
            if (!unidade && vouchers.some(v => v.unidadeClienteId !== unidadeId))
                throw new Error("Selecione uma unidade comum para o modelo.");
            const where = { id: modelo, operadoraId, empresaClienteId: empresaId, unidadeClienteId: unidadeId };
            if (natureza === "Fixo" && await tx.modeloVoucherFixo.count({ where }))
                dados.modeloFixoId = modelo;
            else if (natureza === "Turno" && await tx.modeloVoucherTurno.count({ where }))
                dados.modeloTurnoId = modelo;
            else
                throw new Error("Modelo inválido para a natureza, empresa ou unidade.");
        }
        const grupos = new Map();
        for (const v of vouchers) {
            const data = { ...dados };
            const saida = v.tipoCorrida === "Saida";
            if (input.origem)
                data.origem = saida ? input.origemSaida ?? input.origem : input.origem;
            if (input.destino)
                data.destino = saida ? input.destinoSaida ?? input.destino : input.destino;
            if (input.dataProgramada !== undefined || input.horaProgramada !== undefined)
                data.dataHoraProgramado = combinarProgramacao(v.dataHoraProgramado, input.dataProgramada, input.horaProgramada);
            const chave = JSON.stringify([data.dataHoraProgramado, data.origem, data.destino]);
            const grupo = grupos.get(chave);
            if (grupo)
                grupo.ids.push(v.id);
            else
                grupos.set(chave, { ids: [v.id], data });
        }
        for (const grupo of grupos.values()) {
            const { count } = await tx.voucher.updateMany({
                where: { operadoraId, id: { in: grupo.ids } }, data: grupo.data,
            });
            if (count !== grupo.ids.length)
                throw new Error("A seleção mudou. Atualize o relatório.");
        }
        return { count: ids.length };
    }, { isolationLevel: "RepeatableRead", timeout: 30000 });
}
