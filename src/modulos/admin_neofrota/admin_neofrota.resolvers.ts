import { randomBytes } from "node:crypto";
import { prisma } from "../../prisma";
import { perfilOperadora, salvarNotaOperadora } from "./perfilOperadora";
import { catalogoCarros, cadastrarMarca, cadastrarModelo } from "./catalogo";
import {
  campos, conferir, Contexto, encerrar, exigirAdminNeofrota, falha,
  hashSenha, identidade, resumo,
} from "./auth";

type Cadastro = { nome: string; email: string; senha: string };
type Edicao = Partial<Cadastro & { ativo: boolean }>;
const contas = prisma.adminNeofrota;

function numero(id: string) {
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) falha("ID inválido.");
  return Number(id);
}

function tratarErro(err: unknown): never {
  const code = (err as { code?: string })?.code;
  if (code === "P2002") falha("E-mail já cadastrado.");
  if (code === "P2025") falha("Conta indisponível ou sessão alterada.");
  throw err;
}

export const adminNeofrotaResolvers = {
  AdminNeofrota: {
    criadoEm: (admin: { criadoEm: Date }) => admin.criadoEm.toISOString(),
  },
  Query: {
    catalogoCarros,
    perfilOperadora,
    async resumoOperadoras(_: unknown, args: unknown, ctx: Contexto) {
      await exigirAdminNeofrota(ctx);
      const dados = await prisma.operadora.findMany({
        orderBy: { nome: "asc" },
        include: { _count: { select: { voucher: true, carro: true } } },
      });
      return dados.map(({ _count, ...operadora }) => ({
        operadora, vouchers: _count.voucher, carros: _count.carro,
      }));
    },
    async frotaPainel(_: unknown, args: unknown, ctx: Contexto) {
      await exigirAdminNeofrota(ctx);
      const grupos = await prisma.carro.groupBy({
        by: ["marca", "modelo", "cor"],
        where: { operadoraId: { not: null } },
        orderBy: [{ marca: "asc" }, { modelo: "asc" }, { cor: "asc" }],
        _count: { _all: true },
      });
      return grupos.map(({ _count, ...grupo }) => ({ ...grupo, quantidade: _count._all }));
    },
    meuAdminNeofrota: (_: unknown, args: unknown, ctx: Contexto) => exigirAdminNeofrota(ctx),
    async adminNeofrotas(_: unknown, args: unknown, ctx: Contexto) {
      await exigirAdminNeofrota(ctx, true);
      return contas.findMany({ select: campos, orderBy: { nome: "asc" } });
    },
    async adminNeofrota(_: unknown, { id }: { id: string }, ctx: Contexto) {
      await exigirAdminNeofrota(ctx, true);
      return contas.findUnique({ where: { id: numero(id) }, select: campos });
    },
  },
  Mutation: {
    cadastrarMarca,
    cadastrarModelo,
    salvarNotaOperadora,
    async loginAdminNeofrota(_: unknown, { email, senha }: Pick<Cadastro, "email" | "senha">) {
      const conta = await contas.findUnique({
        where: { email: email.trim().toLowerCase() },
        select: { id: true, senhaHash: true, ativo: true },
      });
      if (senha.length > 256 || !(await conferir(senha, conta?.senhaHash)) || !conta?.ativo)
        falha("E-mail ou senha inválidos.", "UNAUTHENTICATED");

      const token = randomBytes(32).toString("hex");
      const expira = new Date(Date.now() + 8 * 3600000);
      const adminNeofrota = await contas.update({
        where: { id: conta.id, ativo: true, senhaHash: conta.senhaHash },
        data: { sessao: resumo(token), expira },
        select: campos,
      }).catch(tratarErro);
      return { token, expira: expira.toISOString(), adminNeofrota };
    },
    async logoutAdminNeofrota(_: unknown, args: unknown, ctx: Contexto) {
      const { id, sessao } = await exigirAdminNeofrota(ctx);
      await contas.updateMany({ where: { id, sessao }, data: encerrar });
      return true;
    },
    async createAdminNeofrota(_: unknown, { data }: { data: Cadastro }, ctx: Contexto) {
      await exigirAdminNeofrota(ctx, true);
      return contas.create({
        data: {
          ...identidade(data.nome, data.email),
          senhaHash: await hashSenha(data.senha),
          perfil: "seller",
        },
        select: campos,
      }).catch(tratarErro);
    },
    async updateAdminNeofrota(_: unknown, args: { id: string; data: Edicao }, ctx: Contexto) {
      await exigirAdminNeofrota(ctx, true);
      const where = { id: numero(args.id), perfil: "seller" as const };
      const atual = await contas.findUnique({ where, select: campos });
      if (!atual) falha("Conta seller não encontrada.");
      const { nome, email, senha, ativo } = args.data;
      const dados = identidade(nome ?? atual.nome, email ?? atual.email);
      return contas.update({
        where,
        data: {
          nome: nome == null ? undefined : dados.nome,
          email: email == null ? undefined : dados.email,
          ativo: ativo ?? undefined,
          senhaHash: senha == null ? undefined : await hashSenha(senha),
          ...(senha != null || email != null || ativo === false ? encerrar : {}),
        },
        select: campos,
      }).catch(tratarErro);
    },
    async alterarSenhaAdminNeofrota(_: unknown, args: { senhaAtual: string; novaSenha: string }, ctx: Contexto) {
      const { id, sessao } = await exigirAdminNeofrota(ctx);
      const where = { id, sessao, ativo: true };
      const conta = await contas.findUnique({ where, select: { senhaHash: true } });
      if (!conta || !(await conferir(args.senhaAtual, conta.senhaHash)))
        falha("Senha atual incorreta.");
      await contas.update({
        where, data: { ...encerrar, senhaHash: await hashSenha(args.novaSenha) },
        select: { id: true },
      }).catch(tratarErro);
      return true;
    },
  },
};
