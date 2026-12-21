"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.unidadeEmpresaClienteTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.unidadeEmpresaClienteTypes = (0, graphql_tag_1.default) `
  type UnidadeEmpresaCliente {
    id: ID
    nome: String
    cnpj: String
    endRua: String
    endNumero: String
    endBairro: String
    endCep: String
    endCidade: String
    endComplemento: String
    endUf: String
    statusUnidadeCliente: Boolean
    matriz: Boolean
    empresaClienteId: EmpresaCliente
    operadoraId: Operadora
  }
  type Query {
    unidadeEmpresaClientes: [UnidadeEmpresaCliente]
    unidadeEmpresaClienteId(id: ID!): UnidadeEmpresaCliente!
    listaUnidadesEmpresaClienteId(id: ID!): [UnidadeEmpresaCliente]!
    unidadeMatrizEmpresaCliente(empresaClienteId: ID!): UnidadeEmpresaCliente
  }

  input UnidadeEmpresaClienteInput {
    id: ID
    nome: String
    cnpj: String
    endRua: String
    endNumero: String
    endBairro: String
    endCep: String
    endCidade: String
    endComplemento: String
    endUf: String
    statusUnidadeCliente: Boolean
    matriz: Boolean
    empresaClienteId: Int
    operadoraId: Int
  }

  type Mutation {
    createUnidadeEmpresaCliente(
      input: UnidadeEmpresaClienteInput!
    ): UnidadeEmpresaCliente
    updateUnidadeEmpresaCliente(
      id: ID!
      input: UnidadeEmpresaClienteInput!
    ): UnidadeEmpresaCliente
    definirUnidadeMatriz(unidadeId: ID!): UnidadeEmpresaCliente
    deleteUnidadeEmpresaCliente(id: ID!): UnidadeEmpresaCliente
  }
`;
