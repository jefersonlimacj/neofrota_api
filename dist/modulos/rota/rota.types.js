"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.modeloRotaTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.modeloRotaTypes = (0, graphql_tag_1.default) `
  type Rota {
    id: ID!
    origem: String!
    destino: String!
    tributacao: String
    operadoraId: Operadora!
    empresaClienteId: EmpresaCliente!
    rotaValor: [RotaValor]
    vouchers: [Voucher!]
  }

  type Query {
    rotas: [Rota!]
    rota(id: ID!): Rota
    rotaEmpresaClienteId(id: ID!): [Rota]
  }

  input RotaInput {
    origem: String!
    destino: String!
    tributacao: String
    operadoraId: ID!
    empresaClienteId: ID!
  }

  input RotaValorUpsertInput {
    categoria: CategoriasCarros!
    valorViagem: Float
    valorViagemRepasse: Float
    valorHoraParada: Float
    valorHoraParadaRepasse: Float
    valorDeslocamento: Float
    valorDeslocamentoRepasse: Float
    valorPedagio: Float
    pedagioId: ID
  }

  input UpdateRotaComValoresInput {
    id: ID!
    origem: String!
    destino: String!
    tributacao: String
    operadoraId: ID!
    empresaClienteId: ID
    rotaValores: [RotaValorUpsertInput!]!
  }

  type Mutation {
    importarRotas(empresaId: ID!, linhas: [RotaImportacaoInput!]!): ResultadoImportacaoRotas!
    createRota(input: RotaInput!): Rota
    updateRotaComValores(input: UpdateRotaComValoresInput!): Rota!
    updateRota(id: ID!, input: RotaInput!): Rota
    deleteRota(id: ID!): Rota
  }

  input RotaImportacaoInput {
    linha: Int!
    id: ID
    origem: String!
    destino: String!
    tributacao: String
    rotaValores: [RotaValorUpsertInput!]!
  }

  type ResultadoImportacaoRotas {
    criadas: Int!
    atualizadas: Int!
  }
`;
