"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.motoristaTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.motoristaTypes = (0, graphql_tag_1.default) `
  type Motorista {
    id: ID
    nome: String
    email: String
    senha: String
    fotoMotorista: String
    cpf: String
    cnh: String
    vCnh: DateTime
    statusMotorista: Boolean
    tipoMotorista: String
    dataCriacao: String
    operadoraId: Operadora
    statusCnh: Boolean
    placasVinculadas: [String!]!
    veiculosControle: [VeiculoControleMotoristas!]!
  }

  enum MotoristaOrderByField {
    nome
    email
    dataCriacao
  }

  enum SortOrder {
    asc
    desc
  }

  input MotoristaOrderByInput {
    field: MotoristaOrderByField!
    direction: SortOrder!
  }

  type SessaoMotorista {
    motoristaId: ID!
    operadoraId: ID!
    email: String!
    tipoMotorista: String
  }

  type PoliticaAppMotorista {
    androidMinVersionCode: Int!
    androidUrl: String!
  }

  type Query {
    politicaAppMotorista: PoliticaAppMotorista!
    appStoreIdAtualizacaoObrigatoria: String
    sessaoMotorista: SessaoMotorista
    motoristasParaControle(filtro: FiltroControleMotoristas!): PaginaControleMotoristas!
    motoristas: [Motorista]
    motorista(id: ID!): Motorista
    motoristasOperadora(id: ID!, orderBy: MotoristaOrderByInput): [Motorista]
    motoristasAgregados(operadoraId: ID!): [Motorista]
  }

  enum ColunaControleMotoristas {
    id
    nome
    email
    cpf
    tipoMotorista
    placas
    vCnh
  }

  enum SituacaoCnhControle {
    valida
    avencer
    vencida
    semdata
  }

  input FiltroControleMotoristas {
    pagina: Int!
    limite: Int!
    excluidos: Boolean!
    nome: String
    placa: String
    marca: String
    modelo: String
    tipo: String
    cnh: SituacaoCnhControle
    coluna: ColunaControleMotoristas!
    direcao: SortOrder!
  }

  type PaginaControleMotoristas {
    motoristas: [Motorista!]!
    pagina: Int!
    total: Int!
    ativos: Int!
    inativos: Int!
    cnhsAVencer: Int!
    cnhsVencidas: Int!
    tipos: [String!]!
    marcasModelos: [MarcaModeloControleMotoristas!]!
    veiculosSemMotorista: [VeiculoControleMotoristas!]!
  }

  type MarcaModeloControleMotoristas {
    marca: String!
    modelo: String!
  }

  type VeiculoControleMotoristas {
    id: Int!
    placa: String!
    marca: String!
    modelo: String!
    vinculado: Boolean!
  }

  input MotoristaInput {
    nome: String
    email: String
    senha: String
    fotoMotorista: String
    cpf: String
    cnh: String
    vCnh: DateTime
    statusMotorista: Boolean
    tipoMotorista: String
    operadoraId: Int
  }

  type AuthPayload {
    token: String!
  }

  enum TipoMotoristaRestaurado {
    Agregado
    Funcionario
  }

  type Mutation {
    restaurarMotorista(id: ID!, tipo: TipoMotoristaRestaurado!): Motorista!
    ativarMotorista(id: ID!): Motorista!
    createMotorista(input: MotoristaInput!): Motorista!
    updateMotorista(id: ID!, input: MotoristaInput!): Motorista!
    deleteMotorista(id: ID!, email: String!): Motorista
    loginMotorista(email: String!, senha: String!): AuthPayload!
  }
`;
