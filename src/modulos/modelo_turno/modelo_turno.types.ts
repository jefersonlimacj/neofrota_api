import gql from "graphql-tag";

export const modeloVoucherTurnoTypes = gql`
  type ModeloVoucherTurno {
    id: Int!
    nomeModelo: String!
    tributacao: TributacaoModelo
    ativo: Boolean!
    observacao: String

    empresaClienteId: ID!
    unidadeClienteId: ID!
    operadoraId: ID!
    adminUsuarioId: ID!

    origem: String!
    destino: String!

    valorViagem: Decimal
    valorViagemRepasse: Decimal
    valorHoraParada: Decimal
    valorHoraParadaRepasse: Decimal
    valorDeslocamento: Decimal
    valorDeslocamentoRepasse: Decimal
    valorPedagio: Int
    motoristaId: ID
    carroId: Int

    passageirosTurno: [ModeloVoucherTurnoPassageiro!]!

    empresaCliente: EmpresaCliente
    unidadeCliente: UnidadeEmpresaCliente
    operadora: Operadora
    adminUsuario: AdminUsuario
    motorista: Motorista
    carro: Carro
    pedagio: Pedagio
  }

  type ModeloVoucherTurnoPassageiro {
    id: Int!
    modeloTurnoId: Int!
    passageiroId: ID!

    passageiro: Passageiro
  }
  
  input CriarModeloVoucherTurnoInput {
    nomeModelo: String!
    tributacao: TributacaoModelo
    ativo: Boolean
    observacao: String

    empresaClienteId: ID!
    unidadeClienteId: ID!
    operadoraId: ID!
    adminUsuarioId: ID!

    origem: String!
    destino: String!

    valorViagem: Decimal
    valorViagemRepasse: Decimal
    valorHoraParada: Decimal
    valorHoraParadaRepasse: Decimal
    valorDeslocamento: Decimal
    valorDeslocamentoRepasse: Decimal
    valorPedagio: Int

    passageirosIds: [ID!]
  }
  input AtualizarModeloVoucherTurnoInput {
    nomeModelo: String
    tributacao: TributacaoModelo
    ativo: Boolean
    observacao: String

    empresaClienteId: ID
    unidadeClienteId: ID
    operadoraId: ID
    adminUsuarioId: ID

    origem: String
    destino: String

    valorViagem: Decimal
    valorViagemRepasse: Decimal
    valorHoraParada: Decimal
    valorHoraParadaRepasse: Decimal
    valorDeslocamento: Decimal
    valorDeslocamentoRepasse: Decimal
    valorPedagio: Int

    motoristaId: ID
    carroId: Int

    passageirosIds: [ID!]
  }

  input FiltroModeloVoucherTurnoInput {
    nomeModelo: String
    ativo: Boolean
    empresaClienteId: ID
    unidadeClienteId: ID
    operadoraId: ID
    origem: String
    destino: String
  }

  type Query {
    obterModeloVoucherTurno(id: Int!): ModeloVoucherTurno

    listarModelosVoucherTurno(
      filtro: FiltroModeloVoucherTurnoInput
    ): [ModeloVoucherTurno!]!
  }

  type Mutation {
    criarModeloVoucherTurno(
      dados: CriarModeloVoucherTurnoInput!
    ): ModeloVoucherTurno!

    atualizarModeloVoucherTurno(
      id: Int!
      dados: AtualizarModeloVoucherTurnoInput!
    ): ModeloVoucherTurno!

    deletarModeloVoucherTurno(id: Int!): Boolean!
  }
`;
