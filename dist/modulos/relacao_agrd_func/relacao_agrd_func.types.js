"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.relacaoAgrdFuncTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.relacaoAgrdFuncTypes = (0, graphql_tag_1.default) `
  type RelacaoAgrdFunc {
    id: ID
    agregadoId: Int
    funcionarioId: Int
    operadoraId: Int
    motoristaComoAgregado: Motorista
    motoristaComoFuncionario: Motorista
    operadora: Operadora
  }
  type Query {
    relacaoAgrdFuncs: [RelacaoAgrdFunc]
    listaFuncionariosAgregadoId(id: ID!): [RelacaoAgrdFunc]
    relacaoAgrdFuncId(id: ID!): RelacaoAgrdFunc!
  }

  input RelacaoAgrdFuncInput {
    agregadoId: Int
    funcionarioId: Int
    operadoraId: Int
  }

  type Mutation {
    createRelacaoAgrdFunc(input: RelacaoAgrdFuncInput!): RelacaoAgrdFunc
    updateRelacaoAgrdFunc(
      id: ID!
      input: RelacaoAgrdFuncInput!
    ): RelacaoAgrdFunc
    deleteRelacaoAgrdFunc(id: ID!): RelacaoAgrdFunc
  }
`;
