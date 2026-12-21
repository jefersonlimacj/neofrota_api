"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.passageirosTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.passageirosTypes = (0, graphql_tag_1.default) `
  type Passageiro {
    id: ID!
    nome: String
    matricula: String
    telefone: String
    email: String
    ativo: Boolean!
    fotoPerfilPassageiro: String
    endRua: String
    endNumero: String
    endBairro: String
    endCidade: String
    pontoApanha: String
    horarioEmbarque: String
    centroCustoClienteId: CentroCusto
    empresaClienteId: EmpresaCliente
  }

  type Query {
    passageiros: [Passageiro!]!
    passageiro(id: ID!): Passageiro
    passageirosByCentroCustoCliente(centroCustoClienteId: ID!): [Passageiro!]!
    passageirosByEmpresaCliente(empresaClienteId: ID!): [Passageiro!]!
  }

  input PassageiroInput {
    nome: String
    matricula: String
    telefone: String
    email: String
    ativo: Boolean
    endRua: String
    endNumero: String
    endBairro: String
    endCidade: String
    pontoApanha: String
    horarioEmbarque: String
    fotoPerfilPassageiro: String
    centroCustoClienteId: Int
    empresaClienteId: Int
  }

  type Mutation {
    createPassageiro(input: PassageiroInput!): Passageiro!
    updatePassageiro(id: ID!, data: PassageiroInput!): Passageiro!
    deletePassageiro(id: ID!): Passageiro!
  }
`;
