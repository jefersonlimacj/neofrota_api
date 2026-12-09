import { gql } from "graphql-tag";

export const voucherTypes = gql`
  scalar DataTime
  scalar Decimal

  enum NaturezaVoucher {
    Fixo
    Extra
    Turno
  }

  enum TipoCorrida {
    Entrada
    Saida
  }

  enum StatusVoucher {
    Aberto
    EmAndamento
    Concluido
    Cancelado
  }

  type Voucher {
    id: ID!

    # Dados básicos
    origem: String
    destino: String
    dataHoraProgramado: DateTime
    dataHoraConclusao: DateTime
    dataHoraCriacao: DateTime
    dataHoraValidacao: DateTime

    # Outros
    qntTempoParado: DateTime
    assinatura: String
    observacaoMotorista: String
    observacao: String
    validacaoCliente: Boolean
    validadorId: ID
    validador: Solicitante

    # Valores
    valorViagem: Float
    valorViagemRepasse: Float
    valorDeslocamento: Float
    valorDeslocamentoRepasse: Float
    valorHoraParada: Float
    valorHoraParadaRepasse: Float
    valorPedagio: Float
    valorEstacionamento: Float

    # Enum
    natureza: NaturezaVoucher
    tipoCorrida: TipoCorrida
    status: StatusVoucher

    # Relações obrigatórias
    empresaCliente: EmpresaCliente
    empresaClienteId: ID
    unidadeCliente: UnidadeEmpresaCliente
    unidadeClienteId: ID
    motorista: Motorista
    motoristaId: ID
    carro: Carro
    carroId: ID
    adminUsuario: AdminUsuario
    adminUsuarioId: ID
    solicitante: Solicitante
    solicitanteId: ID
    operadora: Operadora
    operadoraId: ID

    # Relações opcionais
    modeloFixo: ModeloVoucherFixo
    modeloTurno: ModeloVoucherTurno
    rota: Rota

    # Relação many
    passageiros: [VoucherPassageiro]
  }

  # Inputs para criação/atualização
  input VoucherCreateInput {
    origem: String
    destino: String
    dataHoraProgramado: DateTime
    valorViagem: Float
    valorViagemRepasse: Float
    valorDeslocamento: Float
    valorDeslocamentoRepasse: Float
    valorHoraParada: Float
    valorHoraParadaRepasse: Float
    valorPedagio: Float
    valorEstacionamento: Float
    qntTempoParado: Int
    assinatura: String
    observacaoMotorista: String
    observacao: String
    natureza: NaturezaVoucher
    tipoCorrida: TipoCorrida
    status: StatusVoucher = Aberto

    # IDs para conectar relações obrigatórias
    empresaClienteId: ID
    unidadeClienteId: ID
    motoristaId: ID
    carroId: ID
    adminUsuarioId: ID
    solicitanteId: ID
    operadoraId: ID

    # IDs para relações opcionais
    modeloFixoId: ID
    modeloTurnoId: ID
    rotaId: ID

    # Para passageiros (array de inputs ou IDs)
    passageiros: [VoucherPassageiroCreateInput]
  }

  input VoucherUpdateInput {
    id: ID!
    origem: String
    destino: String
    dataHoraProgramado: DateTime
    dataHoraConclusao: DateTime
    dataHoraCriacao: DateTime
    dataHoraValidacao: DateTime
    valorViagem: Float
    valorViagemRepasse: Float
    valorDeslocamento: Float
    valorDeslocamentoRepasse: Float
    valorHoraParada: Float
    valorHoraParadaRepasse: Float
    valorPedagio: Float
    valorEstacionamento: Float
    qntTempoParado: Int
    assinatura: String
    observacaoMotorista: String
    observacao: String
    natureza: NaturezaVoucher
    tipoCorrida: TipoCorrida
    status: StatusVoucher
    validacaoCliente: Boolean

    # IDs para atualizar relações
    empresaClienteId: ID
    unidadeClienteId: ID
    motoristaId: ID
    carroId: ID
    adminUsuarioId: ID
    solicitanteId: ID
    validadorId: ID
    operadoraId: ID
    modeloFixoId: ID
    modeloTurnoId: ID
    rotaId: ID

    # Para passageiros (atualização separada, se necessário)
    passageiros: [VoucherPassageiroUpdateInput!]
  }

  input VoucherFilterInput {
    status: StatusVoucher
    natureza: NaturezaVoucher
    motoristaId: ID
    # Adicione filtros relevantes
  }

  input FiltroVouchersInput {
    operadoraId: ID!
    dataInicio: String # Formato esperado: "YYYY-MM-DD"
    dataFim: String # Formato esperado: "YYYY-MM-DD"
    empresaClienteId: ID
    unidadeClienteId: ID
    motoristaId: ID
    solicitanteId: ID
    validadorId: ID
    adminUsuarioId: ID
    modeloFixoId: ID
    modeloTurnoId: ID
    rotaId: ID
    tipoCorrida: String
    natureza: String
    status: String
    validacaoCliente: Boolean
  }

  type BatchPayload {
    count: Int!
  }

  input EditarVouchersEmMassaInput {
    ids: [ID!]!
    natureza: String
    status: String
    tipoCorrida: String
    motoristaId: ID
    dataHoraProgramado: DateTime
    dataHoraConclusao: DateTime
    dataHoraCriacao: DateTime
    adminUsuario: ID
    valorViagem: Float
    valorDeslocamento: Float
    valorHoraParada: Float
    valorViagemRepasse: Float
    valorDeslocamentoRepasse: Float
    valorHoraParadaRepasse: Float
    valorEstacionamento: Float
    valorPedagio: Float
    qntTempoParado: Int
    observacao: String
  }

  extend type Query {
    voucher(id: ID!): Voucher
    vouchers(
      operadiraId: ID
      filter: VoucherFilterInput
      limit: Int
      offset: Int
    ): [Voucher!]!
    vouchersIds(ids: [ID!]!, operadoraId: ID!): [Voucher!]
    vouchersPorMotorista(motoristaId: ID!): [Voucher!]!
    vouchersMotoristaData(
      motoristaId: ID!
      diaSelecionado: String!
    ): [Voucher!]!
    voucherOperadoraData(operadoraId: ID!, diaSelecionado: String!): [Voucher!]
    vouchersFiltrados(filtro: FiltroVouchersInput!): [Voucher]
    voucherPassageiro(id: ID!): VoucherPassageiro!
    voucherPassageiros: [VoucherPassageiro]
  }

  # Mutations
  extend type Mutation {
    criarVoucher(input: VoucherCreateInput!): Voucher!
    gerarVouchersEmMassa(inputs: [VoucherCreateInput!]!): [Voucher]
    criarVouchers(input: [VoucherCreateInput!]!): [Voucher!]!
    editarVoucher(input: VoucherUpdateInput!): Voucher!
    deletarVoucher(id: ID!): Boolean!
    editarVouchersEmMassa(input: EditarVouchersEmMassaInput!): BatchPayload!
  }
`;
