"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.carroTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.carroTypes = (0, graphql_tag_1.default) `
  type Carro {
    id: ID
    placa: String
    marca: String
    modelo: String
    cor: String
    crlv: String
    vCrlv: Boolean
    chassi: String
    ano: String
    agregadoId: Motorista
    motoristaId: Motorista
    operadoraId: Operadora
  }

  type Marca {
    id: ID
    nome: String
  }

  type Modelo {
    id: ID
    nome: String
    marcaId: Marca
  }

  type Query {
    carros: [Carro]
    carroId(id: ID!): Carro!
    carrosAgregadoId(id: ID!): [Carro]
    carroMotoristaId(idMotorista: ID!): [Carro]
    marcas: [Marca]
    modelos: [Modelo]
  }

  input CarroInput {
    placa: String
    marca: String
    modelo: String
    cor: String
    crlv: String
    chassi: String
    ano: String
    agregadoId: Int
    motoristaId: Int
    operadoraId: Int
  }

  type Mutation {
    trocarCarroFuncionario(funcionarioId: ID!, carroId: Int!, carroAtualId: Int, outroFuncionarioId: ID): Boolean!
    createCarro(data: CarroInput!): Carro
    updateCarro(id: ID!, data: CarroInput!): Carro
    deleteCarro(id: ID!): Boolean
  }
`;
