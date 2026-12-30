import { historicoVoucher, identificarAutor, prepararEdicao, registrarOrigem, type ContextoVoucher } from "./historicoVoucher";
import { editarVouchersEmMassa } from "./editarVouchersEmMassa";
import { concluirPeloMotorista, reaberturas, type Conclusao } from "./conclusaoMotorista";
import { lerSessao } from "../admin_usuario/admin_usuarios.resolvers";
import { financeiroRestrito, exigirFinanceiro, exigirMotorista } from "../motorista/acessoFinanceiro";
import { Prisma, VoucherPassageiro } from "@prisma/client";
import { prisma } from "../../prisma";
import { validarMotoristasDisponiveis } from "../motorista/motoristaOperacional";

const valorVisivel = async (parent: Record<string, unknown>, _: unknown, { req }: ContextoVoucher,
  info: { fieldName: string }) => (await financeiroRestrito(req)) ? null : parent[info.fieldName];

type FiltroRelatorio = Pick<Prisma.VoucherWhereInput,
  "tipoCorrida" | "natureza" | "status" | "validacaoCliente"> & {
  operadoraId: string;
  dataInicio?: string;
  dataFim?: string;
  empresaClienteId?: string;
  unidadeClienteId?: string;
  motoristaId?: string;
  solicitanteId?: string;
  validadorId?: string;
  modeloFixoId?: string;
  modeloTurnoId?: string;
  rotaId?: string;
  adminUsuarioId?: string;
};

function filtroRelatorio(filtro: FiltroRelatorio): Prisma.VoucherWhereInput {
  const {
    operadoraId,
    dataInicio,
    dataFim,
    empresaClienteId,
    unidadeClienteId,
    motoristaId,
    solicitanteId,
    validadorId,
    modeloFixoId,
    modeloTurnoId,
    rotaId,
    adminUsuarioId,
    tipoCorrida,
    natureza,
    status,
    validacaoCliente,
  } = filtro;

  let filtroData: Prisma.DateTimeFilter | undefined;

  if (dataInicio || dataFim) {
    filtroData = {};
    if (dataInicio) {
      // Início do dia
      filtroData.gte = new Date(`${dataInicio}T00:00:00.000Z`);
    }
    if (dataFim) {
      // Para o 'Até', adicionamos 1 dia para pegar até as 23:59:59 do dia selecionado
      const end = new Date(`${dataFim}T00:00:00.000Z`);
      end.setUTCDate(end.getUTCDate() + 1);
      filtroData.lt = end;
    }
  }

  return {
    operadoraId: BigInt(operadoraId),
    dataHoraProgramado: filtroData,

    empresaClienteId: empresaClienteId ? BigInt(empresaClienteId) : undefined,
    unidadeClienteId: unidadeClienteId ? BigInt(unidadeClienteId) : undefined,
    motoristaId: motoristaId ? BigInt(motoristaId) : undefined,
    solicitanteId: solicitanteId ? BigInt(solicitanteId) : undefined,
    validadorId: validadorId ? BigInt(validadorId) : undefined,
    adminUsuarioId: adminUsuarioId ? BigInt(adminUsuarioId) : undefined,
    tipoCorrida: tipoCorrida || undefined,
    natureza: natureza || undefined,
    status: status || undefined,
    validacaoCliente: validacaoCliente ?? undefined,
    modeloFixoId: modeloFixoId ? Number(modeloFixoId) : undefined,
    modeloTurnoId: modeloTurnoId ? Number(modeloTurnoId) : undefined,
    rotaId: rotaId ? Number(rotaId) : undefined,
  };
}

const selecaoVoucherRelatorio = {
  id: true,
  carroId: true,
  origem: true,
  destino: true,
  dataHoraProgramado: true,
  dataHoraConclusao: true,
  dataHoraValidacao: true,
  valorViagem: true,
  valorViagemRepasse: true,
  valorDeslocamento: true,
  valorDeslocamentoRepasse: true,
  valorHoraParada: true,
  valorHoraParadaRepasse: true,
  valorPedagio: true,
  valorEstacionamento: true,
  qntTempoParado: true,
  natureza: true,
  tipoCorrida: true,
  status: true,
  observacaoMotorista: true,
  observacao: true,
  validacaoCliente: true,
  empresaCliente: { select: { id: true, nome: true, fotoLogoCliente: true } },
  unidadeCliente: { select: { id: true, nome: true } },
  motorista: { select: { id: true, nome: true } },
  adminUsuario: { select: { id: true, nome: true } },
  solicitante: { select: { id: true, nome: true } },
  validador: { select: { id: true, nome: true } },
  modeloFixo: { select: { id: true, nomeModelo: true } },
  modeloTurno: { select: { id: true, nomeModelo: true } },
  rota: { select: { id: true, tributacao: true, origem: true, destino: true } },
} satisfies Prisma.VoucherSelect;

export const voucherResolvers = {
  Query: {
    historicoVoucher,
    voucher: async (_: any, { id }: any) => {
      const v = await prisma.voucher.findUnique({
        where: { id: parseInt(id) },
        include: {
          empresaCliente: true,
          unidadeCliente: true,
          motorista: true,
          carro: true,
          adminUsuario: true,
          solicitante: true,
          validador: true,
          operadora: true,
          modeloFixo: true,
          modeloTurno: true,
          rota: true,
          passageiros: {
            include: {
              passageiro: true,
              voucher: true,
            },
          },
        },
      });
      return v;
    },
    vouchers: async (_: any, { operadoraId, filter, limit, offset }: any) => {
      try {
        const where: any = {};
        if (operadoraId) where.operadoraId = operadoraId;
        if (filter?.status) where.status = filter.status;
        if (filter?.natureza) where.natureza = filter.natureza;
        if (filter?.motoristaId) where.motoristaId = BigInt(filter.motoristaId);

        return await prisma.voucher.findMany({
          where,
          take: limit,
          skip: offset,
          include: {
            empresaCliente: true,
            unidadeCliente: true,
            motorista: true,
            carro: true,
            adminUsuario: true,
            solicitante: true,
            validador: true,
            operadora: true,
            modeloFixo: true,
            modeloTurno: true,
            rota: true,
            passageiros: {
              include: {
                passageiro: true,
                voucher: true,
              },
            },
          },
          orderBy: { dataHoraProgramado: "asc" },
        });
      } catch (error) {
        console.error(error);
        throw error;
      }
    },
    vouchersIds: async (
      _: any,
      { ids, operadoraId }: { ids: string[]; operadoraId: string },
    ) => {
      if (!operadoraId) {
        throw new Error(
          "ID da operadora não foi enviado para a consulta de vouchers.",
        );
      }

      if (!ids || ids.length === 0) {
        return [];
      }

      const idsNumericos = ids
        .map((id) => Number(id))
        .filter((num) => !isNaN(num));

      // 2. Converte para BigInt com segurança
      const operadoraIdBigInt = BigInt(operadoraId);

      const vouchers = await prisma.voucher.findMany({
        where: {
          id: { in: idsNumericos },
          operadoraId: operadoraIdBigInt,
        },
        include: {
          empresaCliente: true,
          unidadeCliente: true,
          motorista: true,
          carro: true,
          adminUsuario: true,
          solicitante: true,
          validador: true,
          operadora: true,
          modeloFixo: true,
          modeloTurno: true,
          rota: true,
          passageiros: {
            include: {
              passageiro: true,
              voucher: true,
            },
          },
        },
      });

      return vouchers;
    },

    vouchersFiltrados: async (_: any, { filtro }: any, { req }: ContextoVoucher) => {
      await exigirFinanceiro(req);
      return await prisma.voucher.findMany({
        where: filtroRelatorio(filtro),
        orderBy: { dataHoraProgramado: "desc" }, // Mais recentes primeiro
        include: {
          empresaCliente: true,
          unidadeCliente: true,
          motorista: true,
          carro: true,
          adminUsuario: true,
          solicitante: true,
          validador: true,
          operadora: true,
          modeloFixo: {
            include: {
              configuracoes: {
                include: {
                  modelo: true,
                },
              },
            },
          },
          modeloTurno: true,
          rota: true,
          passageiros: {
            include: {
              passageiro: true,
              voucher: true,
            },
          },
        },
      });
    },


    vouchersPaginaRelatorio: async (_: unknown, { filtro, pagina, limite }: {
      filtro: FiltroRelatorio;
      pagina: number;
      limite: number;
    }, { req }: ContextoVoucher) => {
      await exigirFinanceiro(req);
      if (pagina < 1 || ![50, 100, 500, 1000, 5000, 10000].includes(limite)) {
        throw new Error("Paginação inválida.");
      }

      const where = filtroRelatorio(filtro);
      const [total, vouchers] = await Promise.all([
        prisma.voucher.count({ where }),
        prisma.voucher.findMany({
          where,
          orderBy: [{ dataHoraProgramado: "desc" }, { id: "desc" }],
          skip: (pagina - 1) * limite,
          take: limite,
          select: selecaoVoucherRelatorio,
        }),
      ]);

      return { total, vouchers };
    },

    resumoVouchersRelatorio: async (_: unknown, { filtro }: { filtro: FiltroRelatorio }, { req }: ContextoVoucher) => {
      await exigirFinanceiro(req);
      const where = filtroRelatorio(filtro);
      const [grupos, motoristas] = await Promise.all([
        prisma.voucher.groupBy({
          by: ["natureza", "qntTempoParado"],
          where,
          _count: { _all: true },
          _sum: {
            valorViagem: true,
            valorViagemRepasse: true,
            valorDeslocamento: true,
            valorDeslocamentoRepasse: true,
            valorPedagio: true,
            valorHoraParada: true,
            valorHoraParadaRepasse: true,
          },
        }),
        prisma.voucher.groupBy({ by: ["motoristaId"], where }),
      ]);

      const resumo = {
        viagem: 0, viagemRepasse: 0, deslocamento: 0, deslocamentoRepasse: 0,
        pedagio: 0, horaParada: 0, horaParadaRepasse: 0, qntHP: 0,
        totalMotoristas: motoristas.length, totalFixos: 0, totalExtras: 0, totalTurnos: 0,
      };

      for (const grupo of grupos) {
        const tempo = grupo.qntTempoParado ?? 0;
        const quantidade = grupo._count._all;
        resumo.viagem += Number(grupo._sum.valorViagem);
        resumo.viagemRepasse += Number(grupo._sum.valorViagemRepasse);
        resumo.deslocamento += Number(grupo._sum.valorDeslocamento);
        resumo.deslocamentoRepasse += Number(grupo._sum.valorDeslocamentoRepasse);
        resumo.pedagio += Number(grupo._sum.valorPedagio);
        resumo.horaParada += Number(grupo._sum.valorHoraParada) * tempo;
        resumo.horaParadaRepasse += Number(grupo._sum.valorHoraParadaRepasse) * tempo;
        resumo.qntHP += tempo * quantidade;
        if (grupo.natureza === "Fixo") resumo.totalFixos += quantidade;
        if (grupo.natureza === "Extra") resumo.totalExtras += quantidade;
        if (grupo.natureza === "Turno") resumo.totalTurnos += quantidade;
      }

      return resumo;
    },

    voucherOperadoraData: async (
      _: any,
      args: { operadoraId: any; diaSelecionado: string },
    ) => {
      function formatarDiaSelecionado(dayYYYYMMDD: string) {
        const start = new Date(`${dayYYYYMMDD}T00:00:00.000Z`);
        const end = new Date(start);
        end.setUTCDate(end.getUTCDate() + 1);
        return { start, end };
      }

      const { start, end } = formatarDiaSelecionado(args.diaSelecionado);

      return await prisma.voucher.findMany({
        where: {
          AND: [
            { operadoraId: args.operadoraId },
            { dataHoraProgramado: { gte: start, lt: end } },
          ],
        },
        orderBy: { dataHoraProgramado: "asc" },
        include: {
          empresaCliente: true,
          unidadeCliente: true,
          motorista: true,
          carro: true,
          adminUsuario: true,
          solicitante: true,
          operadora: true,
          validador: true,
          modeloFixo: true,
          modeloTurno: true,
          rota: true,
          passageiros: {
            include: {
              passageiro: true,
              voucher: true,
            },
          },
        },
      });
    },

    vouchersMotoristaData: async (
      _: any,
      args: { motoristaId: any; diaSelecionado: string },
      { req }: ContextoVoucher,
    ) => {
      const sessao = await exigirMotorista(req);
      if (sessao.motoristaId !== String(args.motoristaId)) throw new Error("Viagem indisponível.");
      function formatarDiaSelecionado(dayYYYYMMDD: string) {
        const start = new Date(`${dayYYYYMMDD}T00:00:00.000Z`);
        const end = new Date(start);
        end.setUTCDate(end.getUTCDate() + 1);
        return { start, end };
      }
      const { start, end } = formatarDiaSelecionado(args.diaSelecionado);

      const viagens = await prisma.voucher.findMany({
        where: {
          AND: [
            { motoristaId: BigInt(sessao.motoristaId), operadoraId: BigInt(sessao.operadoraId) },
            { dataHoraProgramado: { gte: start, lt: end } },
          ],
        },
        include: {
          empresaCliente: true,
          unidadeCliente: true,
          motorista: true,
          carro: true,
          adminUsuario: true,
          solicitante: true,
          validador: true,
          operadora: true,
          modeloFixo: true,
          modeloTurno: true,
          rota: true,
          passageiros: {
            include: {
              passageiro: true,
              voucher: true,
            },
          },
        },
      });
      const versoes = await reaberturas(prisma, BigInt(sessao.operadoraId), viagens.map(v => v.id));
      return viagens.map(v => ({ ...v, reaberturaId: String(versoes.get(v.id)?.id ?? 0) }));
    },

    vouchersPorMotorista: async (_: any, { motoristaId }: any) => {
      try {
        return await prisma.voucher.findMany({
          where: { motoristaId: BigInt(motoristaId) },
          include: {
            empresaCliente: true,
            unidadeCliente: true,
            motorista: true,
            carro: true,
            adminUsuario: true,
            solicitante: true,
            validador: true,
            operadora: true,
            modeloFixo: true,
            modeloTurno: true,
            rota: true,
            passageiros: {
              include: {
                passageiro: true,
                voucher: true,
              },
            },
          },
        });
      } catch (error) {
        console.error(error);
        throw error;
      }
    },

    voucherPassageiro: async (_: any, { id }: any) => {
      try {
        return await prisma.voucherPassageiro.findUnique({
          where: { id: parseInt(id) },
          include: {
            voucher: true,
            passageiro: true,
          },
        });
      } catch (error) {
        throw error;
      }
    },

    voucherPassageiros: async (_: any) => {
      try {
        return await prisma.voucherPassageiro.findMany({
          include: {
            voucher: true,
            passageiro: true,
          },
        });
      } catch (error) {
        console.error(error);
        throw error;
      }
    },
  },

  Voucher: {
    valorViagem: valorVisivel,
    valorViagemRepasse: valorVisivel,
    valorDeslocamento: valorVisivel,
    valorDeslocamentoRepasse: valorVisivel,
    valorHoraParada: valorVisivel,
    valorHoraParadaRepasse: valorVisivel,
    valorPedagio: valorVisivel,
    valorEstacionamento: valorVisivel,
    id: (parent: any) => String(parent.id),
    empresaClienteId: (parent: any) => String(parent.empresaClienteId),
    unidadeClienteId: (parent: any) => String(parent.unidadeClienteId),
    passageiros: async (parent: any) => {
      return await prisma.voucherPassageiro.findMany({
        where: { voucherId: parent.id },
        include: {
          passageiro: true,
        },
      });
    },
  },

  VoucherPassageiro: {
    rateio: valorVisivel,
    id: (parent: VoucherPassageiro) => String(parent.id),
    voucherId: async (parent: VoucherPassageiro) => {
      return await prisma.voucher.findUnique({
        where: { id: parent.voucherId },
      });
    },
    passageiroId: async (parent: VoucherPassageiro) => {
      return await prisma.passageiro.findUnique({
        where: { id: parent.passageiroId },
      });
    },
  },

  Mutation: {
    concluirVoucherMotorista: async (_: unknown, { input }: { input: Conclusao }, { req }: ContextoVoucher) => {
      const sessao = await exigirMotorista(req);
      return prisma.$transaction(tx => concluirPeloMotorista(tx, req, input, BigInt(sessao.motoristaId), BigInt(sessao.operadoraId)));
    },
    criarVoucher: async (_: any, { input }: any, { req }: ContextoVoucher) => {
      const { passageiros, ...voucherData } = input;
      const motoristaId = BigInt(voucherData.motoristaId);
      await validarMotoristasDisponiveis([motoristaId]);

      try {
        return await prisma.$transaction(async tx => {
          const autor = req.headers.authorization ? await identificarAutor(tx, req) : undefined;
          if (autor && autor.operadoraId !== BigInt(voucherData.operadoraId)) throw new Error("Operadora inválida.");
          await registrarOrigem(tx, "Criação individual", req, autor);
          return await tx.voucher.create({
            data: {
              ...voucherData,
              empresaClienteId: BigInt(voucherData.empresaClienteId),
              unidadeClienteId: BigInt(voucherData.unidadeClienteId),
              motoristaId,
              solicitanteId: BigInt(voucherData.solicitanteId),
              adminUsuarioId: BigInt(voucherData.adminUsuarioId),
              operadoraId: BigInt(voucherData.operadoraId),
              carroId: parseInt(voucherData.carroId),
              modeloFixoId: voucherData.modeloFixoId
                ? parseInt(voucherData.modeloFixoId)
                : undefined,
              modeloTurnoId: voucherData.modeloTurnoId
                ? parseInt(voucherData.modeloTurnoId)
                : undefined,
              rotaId: voucherData.rotaId
                ? parseInt(voucherData.rotaId)
                : undefined,
              passageiros: {
                create: passageiros.map((p: any) => ({
                  passageiroId: BigInt(p.passageiroId),
                  horarioEmbarqueReal: p.horarioEmbarqueReal,
                  rateio: p.rateio ? parseFloat(p.rateio) : undefined,
                  statusPresenca: p.statusPresenca || "Agendado",
                })),
              },
            },
            include: {
              empresaCliente: true,
              unidadeCliente: true,
              motorista: true,
              carro: true,
              adminUsuario: true,
              solicitante: true,
              operadora: true,
              modeloFixo: true,
              modeloTurno: true,
              rota: true,
              passageiros: true,
            },
          });
        });
      } catch (error) {
        console.error(error);
      }
    },
    gerarVouchersEmMassa: async (_: any, { inputs }: any, { req }: ContextoVoucher) => {
      // 1. Preparamos os dados dos vouchers para o createMany
      // Nota: createMany exige que os campos IDs sejam passados como escalares (BigInt/Int)
      const vouchersData = inputs.map((v: any) => ({
        origem: v.origem,
        destino: v.destino,
        dataHoraProgramado: new Date(v.dataHoraProgramado),
        natureza: v.natureza,
        tipoCorrida: v.tipoCorrida,
        status: v.status || "Aberto",
        valorViagem: v.valorViagem,
        valorViagemRepasse: v.valorViagemRepasse,
        // ... repita para os outros campos decimais

        // IDs como campos escalares
        adminUsuarioId: BigInt(v.adminUsuarioId),
        empresaClienteId: BigInt(v.empresaClienteId),
        unidadeClienteId: BigInt(v.unidadeClienteId),
        operadoraId: BigInt(v.operadoraId),
        motoristaId: BigInt(v.motoristaId),
        carroId: Number(v.carroId),
        solicitanteId: BigInt(v.solicitanteId || v.adminUsuarioId),
        modeloTurnoId: v.modeloTurnoId ? Number(v.modeloTurnoId) : null,
      }));

      return await prisma.$transaction(
        async (tx) => {
          const autor = req.headers.authorization ? await identificarAutor(tx, req) : undefined;
          if (autor && vouchersData.some((v: { operadoraId: bigint }) => v.operadoraId !== autor.operadoraId))
            throw new Error("Operadora inválida.");
          await registrarOrigem(tx, "Criação em massa", req, autor);
          await validarMotoristasDisponiveis(vouchersData.map((voucher: { motoristaId: bigint }) => voucher.motoristaId), tx);
          const vouchersCriados = [];
          for (const data of vouchersData) {
            const v: any = await tx.voucher.create({
              data: {
                ...data,
                passageiros: {
                  create: inputs[vouchersCriados.length].passageiros.map(
                    (p: any) => ({
                      passageiroId: BigInt(p.passageiroId),
                    }),
                  ),
                },
              },
            });
            vouchersCriados.push(v);
          }
          return vouchersCriados;
        },
        {
          timeout: 60000,
        },
      );
    },

    editarVoucher: async (_: any, { input }: any, { req }: ContextoVoucher) => {
      // Clientes antigos ainda enviam os dados de criação. A edição só registra o autor no histórico.
      const { id, passageiros, adminUsuarioId: _criador, dataHoraCriacao: _criacao, ...updateData } = input;
      const voucherId = Number(id);
      if (lerSessao(req.headers.authorization)?.motoristaId) {
        throw new Error("Use a conclusão de viagem do aplicativo atualizado.");
      }
      return prisma.$transaction(async tx => {
        await prepararEdicao(tx, req, voucherId);
        // 1. Sincroniza passageiros PRIMEIRO (se foi enviado no payload)
        if (passageiros !== undefined) {
          // Filtra os IDs dos vínculos que continuam no voucher
          const idsExistentesParaManter = passageiros
            .filter((p: any) => p.id) // Pega só quem enviou id da tabela VoucherPassageiro
            .map((p: any) => parseInt(p.id));

          // Deleta todos os vínculos antigos deste voucher que NÃO estão na nova lista
          await tx.voucherPassageiro.deleteMany({
            where: {
              voucherId: voucherId,
              id: { notIn: idsExistentesParaManter },
            },
          });

          // Atualiza os que ficaram ou cria os novos
          for (const p of passageiros) {
            if (p.id) {
              // Já existia: Atualiza os dados
              await tx.voucherPassageiro.update({
                where: { id: parseInt(p.id), voucherId },
                data: {
                  horarioEmbarqueReal: p.horarioEmbarqueReal,
                  rateio: p.rateio ? parseFloat(p.rateio) : undefined,
                  statusPresenca: p.statusPresenca,
                },
              });
            } else {
              // Novo: Cria o vínculo no banco
              await tx.voucherPassageiro.create({
                data: {
                  voucherId: voucherId,
                  passageiroId: parseInt(p.passageiroId),
                  horarioEmbarqueReal: p.horarioEmbarqueReal,
                  rateio: p.rateio ? parseFloat(p.rateio) : undefined,
                  statusPresenca: p.statusPresenca || "Agendado",
                },
              });
            }
          }
        }

        // 2. Atualiza o Voucher principal
        await tx.voucher.update({
          where: { id: voucherId },
          data: {
            ...updateData,
            empresaClienteId: updateData.empresaClienteId
              ? BigInt(updateData.empresaClienteId)
              : undefined,
            unidadeClienteId: updateData.unidadeClienteId
              ? BigInt(updateData.unidadeClienteId)
              : undefined,
            motoristaId: updateData.motoristaId
              ? BigInt(updateData.motoristaId)
              : undefined,
            solicitanteId: updateData.solicitanteId
              ? BigInt(updateData.solicitanteId)
              : undefined,
            validadorId:
              updateData.validadorId != null
                ? BigInt(updateData.validadorId)
                : undefined,
            operadoraId: undefined,
            carroId: updateData.carroId
              ? parseInt(updateData.carroId)
              : undefined,
            modeloFixoId: updateData.modeloFixoId
              ? parseInt(updateData.modeloFixoId)
              : undefined,
            modeloTurnoId: updateData.modeloTurnoId
              ? parseInt(updateData.modeloTurnoId)
              : undefined,
            rotaId: updateData.rotaId ? parseInt(updateData.rotaId) : undefined,
          },
        });

        // 3. Retorna o Voucher atualizado com includes
        return await tx.voucher.findUnique({
          where: { id: voucherId },
          include: {
            empresaCliente: true,
            unidadeCliente: true,
            motorista: true,
            carro: true,
            adminUsuario: true,
            solicitante: true,
            operadora: true,
            modeloFixo: true,
            modeloTurno: true,
            rota: true,
            passageiros: true,
          },
        });
      }, { isolationLevel: "RepeatableRead", timeout: 30000 });
    },

    editarVouchersEmMassa,

    deletarVoucher: async (_: any, { id }: any, { req }: ContextoVoucher) => {
      const voucherId = Number(id);
      return prisma.$transaction(async tx => {
        await prepararEdicao(tx, req, voucherId, true);
        await tx.voucherPassageiro.deleteMany({ where: { voucherId } });
        await tx.voucher.delete({ where: { id: voucherId } });
        return true;
      }, { isolationLevel: "RepeatableRead" });
    },
  },
};
