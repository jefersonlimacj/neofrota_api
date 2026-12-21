"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminUsuarioTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.adminUsuarioTypes = (0, graphql_tag_1.default) `
  enum Funcao {
    Master
    Admin
    Finc
    Oper
  }

  type AdminUsuario {
    id: ID
    nome: String
    email: String
    senha: String
    fotoAdminOperadora: String
    funcao: Funcao
    statusAdminOperadora: Boolean
    dataCriacao: String
    operadora: Operadora
  }

  type Query {
    adminUsuarios: [AdminUsuario]
    adminUsuario(id: ID!): AdminUsuario
    adminUsuariosByOperadora(operadoraId: ID!): [AdminUsuario]
  }

  input AdminUsuarioInput {
    nome: String
    email: String
    senha: String
    fotoAdminOperadora: String
    funcao: Funcao
    statusAdminOperadora: Boolean
    dataCriacao: String
    operadoraId: String
  }

  type AuthPayload {
    token: String!
    adminUsuario: AdminUsuario!
  }

  type Mutation {
    createAdminUsuario(data: AdminUsuarioInput!): AdminUsuario
    updateAdminUsuario(id: ID!, data: AdminUsuarioInput!): AdminUsuario
    deleteAdminUsuario(id: ID!): AdminUsuario
    login(email: String!, senha: String!): AuthPayload!
  }
`;
