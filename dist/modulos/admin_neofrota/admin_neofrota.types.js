"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminNeofrotaTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.adminNeofrotaTypes = (0, graphql_tag_1.default) `
  enum PerfilAdminNeofrota {
    owner
    seller
  }

  type AdminNeofrota {
    id: ID!
    nome: String!
    email: String!
    perfil: PerfilAdminNeofrota!
    ativo: Boolean!
    criadoEm: String!
  }

  type SessaoAdminNeofrota {
    token: String!
    expira: String!
    adminNeofrota: AdminNeofrota!
  }

  input CriarAdminNeofrotaInput {
    nome: String!
    email: String!
    senha: String!
  }

  input AtualizarAdminNeofrotaInput {
    nome: String
    email: String
    senha: String
    ativo: Boolean
  }

  type ResumoOperadora {
    operadora: Operadora!
    vouchers: Int!
    carros: Int!
  }

  type FrotaPainel {
    marca: String!
    modelo: String!
    cor: String!
    quantidade: Int!
  }

  type NotaOperadora {
    valor: String
    id: ID!
    numero: String
    emissao: String!
    pagamento: String
  }

  input NotaOperadoraInput {
    valor: String
    numero: String
    emissao: String!
    pagamento: String
  }

  type TotaisNatureza {
    Fixo: Int!
    Extra: Int!
    Turno: Int!
  }

  type TotaisCnh {
    valida: Int!
    avencer: Int!
    vencida: Int!
    semdata: Int!
  }

  type PerfilOperadora {
    vouchers: TotaisNatureza!
    motoristas: TotaisCnh!
    notas: [NotaOperadora!]!
  }

  type MarcaCatalogo {
    id: ID!
    nome: String!
    modelos: [ModeloCatalogo!]!
  }

  type ModeloCatalogo {
    id: ID!
    nome: String!
    pasta: String
    coresExistentes: [String!]!
    fotosPorCor: [FotoCatalogo!]!
  }

  type FotoCatalogo {
    cor: String!
    versao: Float!
  }

  type CatalogoCarros {
    avisoFotos: String
    marcas: [MarcaCatalogo!]!
    cores: [String!]!
  }

  extend type Query {
    catalogoCarros: CatalogoCarros!
    perfilOperadora(operadoraId: ID!): PerfilOperadora!
    resumoOperadoras: [ResumoOperadora!]!
    frotaPainel: [FrotaPainel!]!
    meuAdminNeofrota: AdminNeofrota!
    adminNeofrotas: [AdminNeofrota!]!
    adminNeofrota(id: ID!): AdminNeofrota
  }

  extend type Mutation {
    cadastrarMarca(nome: String!): Marca!
    cadastrarModelo(marcaId: ID!, nome: String!): Modelo!
    salvarNotaOperadora(operadoraId: ID!, id: ID, data: NotaOperadoraInput!): NotaOperadora!
    loginAdminNeofrota(email: String!, senha: String!): SessaoAdminNeofrota!
    logoutAdminNeofrota: Boolean!
    "Cria uma conta seller. Apenas owner."
    createAdminNeofrota(data: CriarAdminNeofrotaInput!): AdminNeofrota!
    "Edita ou desativa uma conta seller. Apenas owner."
    updateAdminNeofrota(id: ID!, data: AtualizarAdminNeofrotaInput!): AdminNeofrota!
    alterarSenhaAdminNeofrota(senhaAtual: String!, novaSenha: String!): Boolean!
  }
`;
