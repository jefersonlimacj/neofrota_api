"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.empresaClienteTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.empresaClienteTypes = (0, graphql_tag_1.default) `
  type EmpresaCliente {
    id: ID
    nome: String
    rSocial: String
    cnpj: String
    fotoLogoCliente: String
    operadoraId: Operadora
    statusCliente: Boolean
  }
  type Query {
    empresasClientes: [EmpresaCliente]!
    empresaClienteOper(operadoraId: String): [EmpresaCliente]!
    empresaClienteId(id: ID!): EmpresaCliente!
  }

  input EmpresaClienteInput {
    nome: String
    rSocial: String
    cnpj: String
    fotoLogoCliente: String
    operadoraId: ID
    statusCliente: Boolean
  }

  type Mutation {
    createEmpresaCliente(data: EmpresaClienteInput!): EmpresaCliente
    updateEmpresaCliente(id: ID!, data: EmpresaClienteInput!): EmpresaCliente
    deleteEmpresaCliente(id: ID!): EmpresaCliente
  }
`;
