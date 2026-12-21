"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lancamentoTypes = void 0;
const graphql_tag_1 = require("graphql-tag");
exports.lancamentoTypes = (0, graphql_tag_1.gql) `
  enum TipoLancamento {
    Credito
    Desconto
  }

  type LancamentoMotorista {
    id: ID!
    descricao: String!
    valor: Float!
    tipo: TipoLancamento!
    dataHora: DateTime!
    motorista: Motorista!
    adminUsuario: AdminUsuario!
    operadora: Operadora!
  }

  input filtroLancamento {
    tipo: TipoLancamento
    dataInicial: DateTime
    dataFinal: DateTime
    motoristaId: ID
    adminUsuarioId: ID
    operadoraId: ID
  }

  type Query {
    lancamentos(filter: filtroLancamento): [LancamentoMotorista]
  }

  input LancamentoMotoristaInput {
    descricao: String!
    valor: Float!
    tipo: TipoLancamento!
    dataHora: DateTime!
    motoristaId: ID!
    adminUsuarioId: ID!
    operadoraId: ID!
  }

  type Mutation {
    criarLancamentoMotorista(
      input: LancamentoMotoristaInput!
    ): LancamentoMotorista

    editarLancamentoMotorista(
      descricao: String!
      valor: Float!
      tipo: TipoLancamento!
    ): LancamentoMotorista

    deletarLancamentoMotorista(id: ID!): LancamentoMotorista
  }
`;
