"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.operadoraTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.operadoraTypes = (0, graphql_tag_1.default) `
  type Operadora {
    id: ID!
    nome: String
    slug: String
    logoOperadora: String
    cnpj: String
    rSocial: String
    endRua: String
    endNumero: String
    endBairro: String
    endCep: String
    endCidade: String
    endUf: String
    statusOperadora: Boolean
    dataCriacao: String
  }

  type Query {
    operadoras: [Operadora]!
    operadoraId(id: ID!): Operadora!
  }

  input OperadoraInput {
    nome: String
    slug: String
    logoOperadora: String
    cnpj: String
    rSocial: String
    endRua: String
    endNumero: String
    endBairro: String
    endCep: String
    endCidade: String
    endUf: String
  }

  type Mutation {
    definirStatusOperadora(id: ID!, ativa: Boolean!): Operadora!
    createOperadora(data: OperadoraInput!): Operadora!
    updateOperadora(id: ID!, data: OperadoraInput!): Operadora!
    deleteOperadora(id: ID!): Operadora!
  }
`;
