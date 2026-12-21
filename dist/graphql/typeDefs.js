"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.typeDefs = void 0;
const merge_1 = require("@graphql-tools/merge");
const admin_neofrota_types_1 = require("../modulos/admin_neofrota/admin_neofrota.types");
const graphql_tag_1 = __importDefault(require("graphql-tag"));
// 1. Importar todos os arquivos de types dos seus módulos
const operadoras_types_1 = require("../modulos/operadora/operadoras.types");
const admin_usuarios_types_1 = require("../modulos/admin_usuario/admin_usuarios.types");
const motoristas_types_1 = require("../modulos/motorista/motoristas.types");
const empresas_cliente_type_1 = require("../modulos/empresa_cliente/empresas_cliente.type");
const unidade_empresa_cliente_types_1 = require("../modulos/unidade_empresa_cliente/unidade_empresa_cliente.types");
const relacao_agrd_func_types_1 = require("../modulos/relacao_agrd_func/relacao_agrd_func.types");
const solicitante_typedefs_1 = require("../modulos/solicitante/solicitante.typedefs");
const centro_custo_types_1 = require("../modulos/centro_custo/centro_custo.types");
const carro_types_1 = require("../modulos/carro/carro.types");
const modelo_fixo_types_1 = require("../modulos/modelo_fixo/modelo_fixo.types");
const rota_types_1 = require("../modulos/rota/rota.types");
const rota_valor_type_1 = require("../modulos/rota_valor/rota_valor.type");
const voucher_type_1 = require("../modulos/voucher/voucher.type");
const pedagio_types_1 = require("../modulos/pedagio/pedagio.types");
const passageiros_types_1 = require("../modulos/passageiros/passageiros.types");
const modelo_turno_types_1 = require("../modulos/modelo_turno/modelo_turno.types");
const voucher_passageiro_types_1 = require("../modulos/voucher_passageiro/voucher_passageiro.types");
const financeiro_types_1 = require("../modulos/financeiro/financeiro.types");
const lancamento_types_1 = require("../modulos/lancamentos/lancamento.types");
// 2. Criar um typeDef base.
// Essencial para que os "extend type Query" e "extend type Mutation" dos módulos
// tenham um ponto de partida para se acoplar.
const baseTypeDefs = (0, graphql_tag_1.default) `
  scalar DateTime

  enum TributacaoModelo {
    ICMS
    ISS
  }

  type Query {
    _empty: String
  }

  type Mutation {
    _empty: String
  }
`;
// 3. Colocar todos os types em um array
const typeDefsArray = [
    baseTypeDefs,
    admin_neofrota_types_1.adminNeofrotaTypes,
    operadoras_types_1.operadoraTypes,
    admin_usuarios_types_1.adminUsuarioTypes,
    motoristas_types_1.motoristaTypes,
    empresas_cliente_type_1.empresaClienteTypes,
    unidade_empresa_cliente_types_1.unidadeEmpresaClienteTypes,
    relacao_agrd_func_types_1.relacaoAgrdFuncTypes,
    solicitante_typedefs_1.solicitanteTypes,
    centro_custo_types_1.centroCustoTypes,
    carro_types_1.carroTypes,
    modelo_fixo_types_1.modeloVoucherFixoTypes,
    modelo_turno_types_1.modeloVoucherTurnoTypes,
    rota_types_1.modeloRotaTypes,
    rota_valor_type_1.rotaValorTypes,
    voucher_type_1.voucherTypes,
    pedagio_types_1.pedagioTypes,
    passageiros_types_1.passageirosTypes,
    voucher_passageiro_types_1.voucherPassageiroTypes,
    financeiro_types_1.moduloFinanceiroTypes,
    lancamento_types_1.lancamentoTypes,
    modelo_turno_types_1.modeloVoucherTurnoTypes,
];
// 4. Exportar o resultado do merge
exports.typeDefs = (0, merge_1.mergeTypeDefs)(typeDefsArray);
