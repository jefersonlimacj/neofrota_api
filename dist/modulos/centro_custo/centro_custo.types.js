"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.centroCustoTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.centroCustoTypes = (0, graphql_tag_1.default) `
  type CentroCusto {
    id: ID
    nome: String
    codigo: String
    empresaClienteId: EmpresaCliente
    operadoraId: Operadora
  }
  type Query {
    centroCustos: [CentroCusto]
    centroCustoId(id: ID!): CentroCusto!
    centroCustoEmpresaClienteId(id: ID!): [CentroCusto]
  }

  input CentroCustoInput {
    nome: String
    codigo: String
    empresaClienteId: Int
    operadoraId: Int
  }

  type Mutation{
    createCentroCusto(input: CentroCustoInput!): CentroCusto
    updateCentroCusto(id: ID!, input: CentroCustoInput!): CentroCusto
    deleteCentroCusto(id: ID!): CentroCusto
  }
`;
