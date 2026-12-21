"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.modeloVoucherTurnoTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.modeloVoucherTurnoTypes = (0, graphql_tag_1.default) `
  type ModeloVoucherTurno {
    id: Int!
    nomeModelo: String!
    tributacao: TributacaoModelo
    ativo: Boolean!
    observacao: String

    empresaClienteId: ID!
    unidadeClienteId: ID!
    operadoraId: ID!
    adminUsuarioId: ID!

    origem: String!
    destino: String!

    valorViagem: Decimal
    valorViagemRepasse: Decimal
    valorHoraParada: Decimal
    valorHoraParadaRepasse: Decimal
    valorDeslocamento: Decimal
    valorDeslocamentoRepasse: Decimal
    valorPedagio: Int
    motoristaId: ID
    carroId: Int

    passageirosTurno: [ModeloVoucherTurnoPassageiro!]!

    empresaCliente: EmpresaCliente
    unidadeCliente: UnidadeEmpresaCliente
    operadora: Operadora
    adminUsuario: AdminUsuario
    motorista: Motorista
    carro: Carro
    pedagio: Pedagio
  }

  type ModeloVoucherTurnoPassageiro {
    id: Int!
    modeloTurnoId: Int!
    passageiroId: ID!

    passageiro: Passageiro
  }
  
  input CriarModeloVoucherTurnoInput {
    nomeModelo: String!
    tributacao: TributacaoModelo
    ativo: Boolean
    observacao: String

    empresaClienteId: ID!
    unidadeClienteId: ID!
    operadoraId: ID!
    adminUsuarioId: ID!

    origem: String!
    destino: String!

    valorViagem: Decimal
    valorViagemRepasse: Decimal
    valorHoraParada: Decimal
    valorHoraParadaRepasse: Decimal
    valorDeslocamento: Decimal
    valorDeslocamentoRepasse: Decimal
    valorPedagio: Int

    passageirosIds: [ID!]
  }
  input AtualizarModeloVoucherTurnoInput {
    nomeModelo: String
    tributacao: TributacaoModelo
    ativo: Boolean
    observacao: String

    empresaClienteId: ID
    unidadeClienteId: ID
    operadoraId: ID
    adminUsuarioId: ID

    origem: String
    destino: String

    valorViagem: Decimal
    valorViagemRepasse: Decimal
    valorHoraParada: Decimal
    valorHoraParadaRepasse: Decimal
    valorDeslocamento: Decimal
    valorDeslocamentoRepasse: Decimal
    valorPedagio: Int

    motoristaId: ID
    carroId: Int

    passageirosIds: [ID!]
  }

  input FiltroModeloVoucherTurnoInput {
    nomeModelo: String
    ativo: Boolean
    empresaClienteId: ID
    unidadeClienteId: ID
    operadoraId: ID
    origem: String
    destino: String
  }

  type Query {
    obterModeloVoucherTurno(id: Int!): ModeloVoucherTurno

    listarModelosVoucherTurno(
      filtro: FiltroModeloVoucherTurnoInput
    ): [ModeloVoucherTurno!]!
  }

  type Mutation {
    criarModeloVoucherTurno(
      dados: CriarModeloVoucherTurnoInput!
    ): ModeloVoucherTurno!

    atualizarModeloVoucherTurno(
      id: Int!
      dados: AtualizarModeloVoucherTurnoInput!
    ): ModeloVoucherTurno!

    deletarModeloVoucherTurno(id: Int!): Boolean!
  }
`;
