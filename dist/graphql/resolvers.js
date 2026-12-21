"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolvers = void 0;
const merge_1 = require("@graphql-tools/merge");
const admin_neofrota_resolvers_1 = require("../modulos/admin_neofrota/admin_neofrota.resolvers");
// 1. Importar todos os arquivos de resolvers dos seus módulos
const operadoras_resolvers_1 = require("../modulos/operadora/operadoras.resolvers");
const admin_usuarios_resolvers_1 = require("../modulos/admin_usuario/admin_usuarios.resolvers");
const motoristas_resolvers_1 = require("../modulos/motorista/motoristas.resolvers");
const empresas_cliente_resolvers_1 = require("../modulos/empresa_cliente/empresas_cliente.resolvers");
const unidade_empresa_cliente_resolvers_1 = require("../modulos/unidade_empresa_cliente/unidade_empresa_cliente.resolvers");
const relacao_agrd_func_resolvers_1 = require("../modulos/relacao_agrd_func/relacao_agrd_func.resolvers");
const solicitante_resolvers_1 = require("../modulos/solicitante/solicitante.resolvers");
const centro_custo_resolvers_1 = require("../modulos/centro_custo/centro_custo.resolvers");
const carro_resolvers_1 = require("../modulos/carro/carro.resolvers");
const modelo_fixo_resolvers_1 = require("../modulos/modelo_fixo/modelo_fixo.resolvers");
const rota_resolvers_1 = require("../modulos/rota/rota.resolvers");
const rota_valor_resolvers_1 = require("../modulos/rota_valor/rota_valor.resolvers");
const voucher_resolvers_1 = require("../modulos/voucher/voucher.resolvers");
const pedagio_resolvers_1 = require("../modulos/pedagio/pedagio.resolvers");
const passageiros_resolvers_1 = require("../modulos/passageiros/passageiros.resolvers");
const modelo_turno_resovers_1 = require("../modulos/modelo_turno/modelo_turno.resovers");
const financeiro_resolvers_1 = require("../modulos/financeiro/financeiro.resolvers");
const lancamento_resolvers_1 = require("../modulos/lancamentos/lancamento.resolvers");
// 2. Colocar todos os resolvers em um array
const resolversArray = [
    admin_neofrota_resolvers_1.adminNeofrotaResolvers,
    operadoras_resolvers_1.operadoraResolvers,
    admin_usuarios_resolvers_1.adminUsuarioResolvers,
    motoristas_resolvers_1.motoristaResolvers,
    empresas_cliente_resolvers_1.empresaClienteResolvers,
    unidade_empresa_cliente_resolvers_1.unidadeEmpresaClienteResolvers,
    relacao_agrd_func_resolvers_1.relacaoAgrdFuncResolvers,
    solicitante_resolvers_1.solicitanteResolvers,
    centro_custo_resolvers_1.CentroCustoResolvers,
    carro_resolvers_1.carroResolvers,
    modelo_fixo_resolvers_1.modeloVoucherFixoResolvers,
    rota_resolvers_1.modeloRotaResolvers,
    rota_valor_resolvers_1.rotaValorResolvers,
    voucher_resolvers_1.voucherResolvers,
    pedagio_resolvers_1.pedagioResolvers,
    passageiros_resolvers_1.passageirosResolvers,
    financeiro_resolvers_1.moduloFinanceiroResolvers,
    lancamento_resolvers_1.lancamentosResolvers,
    modelo_turno_resovers_1.modeloVoucherTurnoResolvers,
];
// 3. Exportar o resultado do merge
exports.resolvers = (0, merge_1.mergeResolvers)(resolversArray);
