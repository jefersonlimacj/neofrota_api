"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.moduloFinanceiroTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.moduloFinanceiroTypes = (0, graphql_tag_1.default) `
  type FaturamentoOperadoraTotal {
    operadoraId: ID!
    qtdVouchers: Int!
    totalFaturado: String!
  }

  type FaturamentoEmpresaCliente {
    empresaCliente: ID!
    qntVouchers: Int!
    totalFaturado: String!
  }

  type FaturamentoMotorosita {
    mes: Float!
    totalCorridas: Int
    valorViagemRepasse: Float
    valorDeslocamentoRepasse: Float
    valorHoraParadaRepasse: Float
    valorPedagio: Float
    valorEstacionamento: Float
    faturamentoTotal: Float
  }

  type FaturamentoDiario {
    dia: String!
    valor: Float!
  }

  type Query {
    faturamentoTotalOperadoraID(
      inicio: DateTime!
      fim: DateTime!
      operadoraId: ID!
      status: String
    ): FaturamentoOperadoraTotal!

    faturamentoParcialOperadoraID(
      inicio: DateTime!
      fim: DateTime!
      operadoraId: ID!
      status: String!
      natureza: String!
    ): FaturamentoOperadoraTotal!

    faturamentoRepasseParcialOperadoraID(
      inicio: DateTime!
      fim: DateTime!
      operadoraId: ID!
      status: String!
      natureza: String!
    ): FaturamentoOperadoraTotal!

    faturamentoDiarioOperadora(
      inicio: DateTime!
      fim: DateTime!
      operadoraId: ID!
      status: String
    ): [FaturamentoDiario!]!

    resumoFaturamento(
      motoristaId: String!
      ano: Float!
    ): [FaturamentoMotorosita]

    faturamentoEmpresaClienteId(
      inicio: DateTime!
      fim: DateTime!
      empresaClienteId: ID!
      status: String
      natureza: String
    ): FaturamentoEmpresaCliente!
  }
`;
