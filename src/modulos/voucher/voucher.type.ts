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
    reaberturaId: ID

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

  type PaginaVouchersRelatorio {
    vouchers: [Voucher!]!
    total: Int!
  }

  type ResumoVouchersRelatorio {
    viagem: Float!
    viagemRepasse: Float!
    deslocamento: Float!
    deslocamentoRepasse: Float!
    pedagio: Float!
    horaParada: Float!
    horaParadaRepasse: Float!
    qntHP: Int!
    totalMotoristas: Int!
    totalFixos: Int!
    totalExtras: Int!
    totalTurnos: Int!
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
    natureza: NaturezaVoucher
    status: StatusVoucher
    tipoCorrida: TipoCorrida
    motoristaId: ID
    carroId: ID
    empresaClienteId: ID
    unidadeClienteId: ID
    solicitanteId: ID
    modeloId: ID
    rotaId: ID
    origem: String
    destino: String
    origemSaida: String
    destinoSaida: String
    dataProgramada: String
    horaProgramada: String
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

  type CampoHistoricoVoucher {
    campo: String!
    antes: String
    depois: String
  }

  type EventoVoucher {
    id: ID!
    instante: String!
    transacao: String!
    acao: String!
    passageiroId: ID
    perfil: String!
    autorId: ID
    autorNome: String
    origem: String!
    tela: String
    ip: String
    alteracoes: [CampoHistoricoVoucher!]!
  }

  extend type Query {
    historicoVoucher(voucherId: Int!, antes: ID): [EventoVoucher!]!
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
    vouchersPaginaRelatorio(filtro: FiltroVouchersInput!, pagina: Int!, limite: Int!): PaginaVouchersRelatorio!
    resumoVouchersRelatorio(filtro: FiltroVouchersInput!): ResumoVouchersRelatorio!
    vouchersFiltrados(filtro: FiltroVouchersInput!): [Voucher]
    voucherPassageiro(id: ID!): VoucherPassageiro!
    voucherPassageiros: [VoucherPassageiro]
  }

  input PresencaMotoristaInput {
    id: ID!
    passageiroId: ID!
    horarioEmbarqueReal: DateTime!
    statusPresenca: StatusPresenca!
  }

  input ConclusaoMotoristaInput {
    id: ID!
    reaberturaId: ID
    assinatura: String!
    dataHoraConclusao: DateTime!
    qntTempoParado: Int!
    observacaoMotorista: String
    passageiros: [PresencaMotoristaInput!]!
  }

  type ConfirmacaoVoucherMotorista {
    id: ID!
  }

  # Mutations
  extend type Mutation {
    criarVoucher(input: VoucherCreateInput!): Voucher!
    gerarVouchersEmMassa(inputs: [VoucherCreateInput!]!): [Voucher]
    criarVouchers(input: [VoucherCreateInput!]!): [Voucher!]!
    editarVoucher(input: VoucherUpdateInput!): Voucher!
    concluirVoucherMotorista(input: ConclusaoMotoristaInput!): ConfirmacaoVoucherMotorista!
    deletarVoucher(id: ID!): Boolean!
    editarVouchersEmMassa(input: EditarVouchersEmMassaInput!): BatchPayload!
  }
`;
