"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProgramacaoDia = ProgramacaoDia;
const historicoVoucher_1 = require("../modulos/voucher/historicoVoucher");
const prisma_1 = require("../prisma");
async function ProgramacaoDia() {
    const hoje = new Date().getDay();
    // Mapeia o número do dia para o nome da coluna no Prisma
    const diasDaSemanaMap = [
        "domingo",
        "segunda",
        "terca",
        "quarta",
        "quinta",
        "sexta",
        "sabado",
    ];
    const colunaDiaAtual = diasDaSemanaMap[hoje]; // Ex: Retorna 'segunda'
    // Busca apenas os modelos ativos que devem rodar HOJE
    const modelosParaHoje = await prisma_1.prisma.modeloVoucherFixo.findMany({
        where: {
            ativo: true,
            configuracoes: {
                some: {
                    [colunaDiaAtual]: true, // A magia agora acontece na tabela certa!
                },
            },
        },
        include: {
            empresaCliente: true,
            unidadeCliente: true,
            passageirosFixos: true,
            pedagio: true,
            configuracoes: {
                where: {
                    [colunaDiaAtual]: true,
                },
                include: {
                    motorista: true,
                    carro: true,
                },
            },
        },
    });
    for (const modelo of modelosParaHoje) {
        for (const config of modelo.configuracoes) {
            if (config.motorista.tipoMotorista === "Excluido" || config.motorista.statusMotorista === false)
                continue;
            try {
                const horarioLimpo = config.horario.trim();
                const [hora, minuto] = horarioLimpo.split(":");
                // 2. Cria a data atual e injeta a hora do banco
                const dataProgramada = new Date();
                dataProgramada.setHours(Number(hora), Number(minuto), 0, 0);
                const offsetMinutos = dataProgramada.getTimezoneOffset();
                dataProgramada.setMinutes(dataProgramada.getMinutes() - offsetMinutos);
                // Usa o prisma.voucher.create diretamente aqui
                await prisma_1.prisma.$transaction(async (tx) => {
                    await (0, historicoVoucher_1.registrarOrigem)(tx, "Programação de fixos");
                    return tx.voucher.create({
                        data: {
                            adminUsuarioId: modelo.adminUsuarioId,
                            carroId: config.carroId,
                            dataHoraProgramado: dataProgramada.toISOString(),
                            destino: config.destino,
                            empresaClienteId: modelo.empresaClienteId,
                            modeloFixoId: modelo.id,
                            motoristaId: config.motoristaId,
                            natureza: "Fixo",
                            operadoraId: modelo.operadoraId,
                            origem: config.origem,
                            tipoCorrida: config.tipo,
                            unidadeClienteId: modelo.unidadeClienteId,
                            valorDeslocamento: modelo.valorDeslocamento,
                            valorDeslocamentoRepasse: modelo.valorDeslocamentoRepasse,
                            valorHoraParada: modelo.valorHoraParada,
                            valorHoraParadaRepasse: modelo.valorHoraParadaRepasse,
                            valorPedagio: modelo.pedagio?.valor ?? null,
                            valorViagem: modelo.valorViagem,
                            valorViagemRepasse: modelo.valorViagemRepasse,
                            // ATENÇÃO: Seu resolver exigia um "solicitanteId".
                            // Como não tem no seu objeto original, estou usando adminUsuarioId como fallback.
                            // Altere se houver uma regra de negócio diferente!
                            solicitanteId: modelo.adminUsuarioId,
                            // Estrutura correta do Prisma para criar relacionamentos simultaneamente
                            passageiros: {
                                create: modelo.passageirosFixos.map((passageiro) => ({
                                    passageiroId: passageiro.passageiroId,
                                    statusPresenca: "Agendado", // Definindo status inicial padrão
                                })),
                            },
                        },
                    });
                });
            }
            catch (error) {
                // Envolver em try/catch é crucial num loop. Se UM voucher der erro (ex: falta de dado),
                // o loop continua e não quebra a geração dos outros.
                console.error(`❌ Erro ao gerar voucher para config ID ${config.id} do modelo ${modelo.nomeModelo}:`, error);
            }
        }
    }
    return modelosParaHoje;
}
