"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.solicitanteTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.solicitanteTypes = (0, graphql_tag_1.default) `
  enum FuncaoSolicitante {
    Finc
    Oper
    Prin
  }

  type Solicitante {
    id: ID
    nome: String
    email: String
    senha: String
    funcao: FuncaoSolicitante
    telefone: String
    operadoraId: Operadora
    statusSolicitante: Boolean
    empresaClienteId: EmpresaCliente
    fotoUrlSolicitante: String
  }
  type Query {
    solicitantes: [Solicitante]
    solicitanteId(id: ID!): Solicitante!
    solicitantesEmpresaClienteId(id: ID!): [Solicitante]
  }

  input SolicitanteInput {
    nome: String
    email: String
    senha: String
    funcao: FuncaoSolicitante
    telefone: String
    operadoraId: Int
    empresaClienteId: Int
    fotoUrlSolicitante: String
    statusSolicitante: Boolean
  }

  type AuthPayloadSolicitante {
    token: String!
    solicitante: Solicitante!
  }

  type Mutation {
    createSolicitante(input: SolicitanteInput!): Solicitante
    updateSolicitante(id: ID!, input: SolicitanteInput!): Solicitante
    deleteSolicitante(id: ID!): Solicitante
    loginSolicitante(email: String!, senha: String!): AuthPayloadSolicitante!
  }
`;
