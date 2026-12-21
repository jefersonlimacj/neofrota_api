"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.modeloVoucherFixoTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.modeloVoucherFixoTypes = (0, graphql_tag_1.default) `
  enum TipoCorrida {
    Entrada
    Saida
  }

  type ModeloVoucherFixo {
    id: Int!
    nomeModelo: String!
    tributacao: TributacaoModelo
    ativo: Boolean!

    empresaClienteId: ID!
    unidadeClienteId: ID!
    operadoraId: ID!
    adminUsuarioId: ID!

    valorViagem: Float
    valorViagemRepasse: Float
    valorHoraParada: Float
    valorHoraParadaRepasse: Float
    valorDeslocamento: Float
    valorDeslocamentoRepasse: Float
    valorPedagio: Int

    passageirosFixos: [ModeloVoucherFixoPassageiro]

    # Relacionamentos
    configuracoes: [ModeloVoucherFixoConfig!]!
    empresaCliente: EmpresaCliente!
    unidadeCliente: UnidadeEmpresaCliente!
    operadora: Operadora!
    pedagio: Pedagio
  }

  type ModeloVoucherFixoConfig {
    id: Int!
    modeloFixoId: Int!
    tipo: TipoCorrida!

    horario: String!

    domingo: Boolean!
    segunda: Boolean!
    terca: Boolean!
    quarta: Boolean!
    quinta: Boolean!
    sexta: Boolean!
    sabado: Boolean!

    origem: String!
    destino: String!

    motoristaId: ID!
    carroId: Int!

    # Relacionamentos
    modelo: ModeloVoucherFixo!
    motorista: Motorista!
    carro: Carro!
  }

  type ModeloVoucherFixoPassageiro {
    id: ID!
    modeloFixoId: Int!
    passageiroId: ID!
    modeloFixo: ModeloVoucherFixo!
    passageiro: Passageiro!
  }

  type Query {
    modelosVoucherFixo(operadoraId: ID!): [ModeloVoucherFixo!]!
    modeloVoucherFixo(id: Int!): ModeloVoucherFixo
  }

  input ModeloVoucherFixoConfigInput {
    tipo: TipoCorrida!

    horario: String!
    domingo: Boolean!
    segunda: Boolean!
    terca: Boolean!
    quarta: Boolean!
    quinta: Boolean!
    sexta: Boolean!
    sabado: Boolean!

    origem: String!
    destino: String!
    motoristaId: ID!
    carroId: Int!
  }

  type ModeloVoucherFixoPassageiro {
    modeloFixoId: Int!
    passageiroId: ID!
  }

  input CreateModeloVoucherFixoInput {
    nomeModelo: String!
    tributacao: TributacaoModelo
    empresaClienteId: ID!
    unidadeClienteId: ID!
    operadoraId: ID!
    adminUsuarioId: ID!

    # Valores
    valorViagem: Float!
    valorViagemRepasse: Float!
    valorHoraParada: Float
    valorHoraParadaRepasse: Float
    valorDeslocamento: Float
    valorDeslocamentoRepasse: Float
    valorPedagio: Int
    passageirosFixos: [VoucherPassageiroCreateInput]

    # O Nested Write acontece aqui
    configuracoes: [ModeloVoucherFixoConfigInput!]!
  }
  input UpdateModeloVoucherFixoInput {
    ativo: Boolean

    nomeModelo: String
    tributacao: TributacaoModelo
    empresaClienteId: ID
    unidadeClienteId: ID
    operadoraId: ID
    adminUsuarioId: ID

    # Valores
    valorViagem: Float
    valorViagemRepasse: Float
    valorHoraParada: Float
    valorHoraParadaRepasse: Float
    valorDeslocamento: Float
    valorDeslocamentoRepasse: Float
    valorPedagio: Int
    passageirosFixos: [VoucherPassageiroCreateInput]

    # O Nested Write acontece aqui
    configuracoes: [ModeloVoucherFixoConfigInput]
  }

  type Mutation {
    importarModelos(natureza: NaturezaModeloCsv!, linhas: [ModeloCsvInput!]!): ResultadoImportacaoModelos!
    createModeloVoucherFixo(
      input: CreateModeloVoucherFixoInput!
    ): ModeloVoucherFixo!
    updateModeloVoucherFixo(
      id: Int!
      input: UpdateModeloVoucherFixoInput!
    ): ModeloVoucherFixo!
  }

  enum NaturezaModeloCsv {
    Fixo
    Turno
  }

  input ModeloCsvInput {
    linha: Int!
    id: Int
    nomeModelo: String!
    tributacao: TributacaoModelo
    ativo: Boolean!
    empresaClienteId: ID!
    unidadeClienteId: ID!
    valorViagem: Float
    valorViagemRepasse: Float
    valorHoraParada: Float
    valorHoraParadaRepasse: Float
    valorDeslocamento: Float
    valorDeslocamentoRepasse: Float
    valorPedagio: Int
    passageirosIds: [ID!]!
    configuracoes: [ModeloVoucherFixoConfigInput!]
    origem: String
    destino: String
    observacao: String
  }

  type ResultadoImportacaoModelos {
    criadas: Int!
    atualizadas: Int!
  }
`;
