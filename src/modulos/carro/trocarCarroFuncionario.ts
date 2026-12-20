import type { Request } from "express";
import { prisma } from "../../prisma";
import { lerSessao } from "../admin_usuario/admin_usuarios.resolvers";

type Troca = {
  funcionarioId: string;
  carroId: number;
  carroAtualId?: number | null;
  outroFuncionarioId?: string | null;
};

export async function trocarCarroFuncionario(_: unknown, args: Troca, { req }: { req: Request }) {
  const sessao = lerSessao(req.headers.authorization);
  if (!sessao?.motoristaId) throw new Error("Entre novamente como agregado.");
  const agregadoId = BigInt(sessao.motoristaId);
  const funcionarioId = BigInt(args.funcionarioId);
  const outro = args.outroFuncionarioId == null ? null : BigInt(args.outroFuncionarioId);
  const atual = args.carroAtualId ?? null;
  const participantes = outro === null ? [funcionarioId] : [funcionarioId, outro];
  // O próprio agregado é validado pela sessão e não possui vínculo consigo mesmo.
  const funcionarios = participantes.filter(id => id !== agregadoId);
  const conflito = "A seleção mudou. Reabra a lista de veículos.";
  if (args.carroId === atual || outro === funcionarioId || (outro !== null && atual === null))
    throw new Error("Seleção de veículos inválida.");

  return prisma.$transaction(async tx => {
    const agregado = await tx.motorista.findUnique({
      where: { id: agregadoId },
      select: { operadoraId: true, tipoMotorista: true, statusMotorista: true },
    });
    if (!agregado?.operadoraId || agregado.tipoMotorista !== "Agregado" || !agregado.statusMotorista)
      throw new Error("Somente agregados ativos podem trocar veículos.");

    const operadoraId = agregado.operadoraId;
    const vinculos = await tx.relacaoAgrdFunc.count({
      where: {
        agregadoId, funcionarioId: { in: funcionarios },
        OR: [{ operadoraId }, { operadoraId: null }],
        motoristaComoFuncionario: { operadoraId, tipoMotorista: "Funcionario" },
      },
    });
    if (vinculos !== funcionarios.length) throw new Error("Funcionário fora da sua equipe.");

    // Compare os vínculos atuais com os que o agregado confirmou na tela.
    const carros = await tx.carro.findMany({
      where: { OR: [{ id: args.carroId }, { motoristaId: { in: participantes } }] },
      select: { id: true, motoristaId: true, agregadoId: true, operadoraId: true },
    });
    if (carros.some(c => c.agregadoId !== agregadoId ||
        (c.operadoraId !== null && c.operadoraId !== operadoraId)))
      throw new Error("Veículo fora da sua frota.");
    if (carros.length !== (atual === null ? 1 : 2) ||
        !carros.some(c => c.id === args.carroId && c.motoristaId === outro) ||
        (atual !== null && !carros.some(c => c.id === atual && c.motoristaId === funcionarioId)))
      throw new Error(conflito);

    if (atual !== null) {
      await tx.carro.update({ where: { id: atual }, data: { motoristaId: outro } });
    }
    await tx.carro.update({ where: { id: args.carroId }, data: { motoristaId: funcionarioId } });
    return true;
  }, { isolationLevel: "Serializable" });
}
