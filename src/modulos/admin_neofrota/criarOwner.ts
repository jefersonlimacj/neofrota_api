import { prisma } from "../../prisma";
import { hashSenha, identidade } from "./auth";

async function criarOwner() {
  const { OWNER_NOME, OWNER_EMAIL, OWNER_SENHA } = process.env;
  if (!OWNER_NOME || !OWNER_EMAIL || !OWNER_SENHA)
    throw Error("Informe OWNER_NOME, OWNER_EMAIL e OWNER_SENHA temporariamente.");
  const dados = identidade(OWNER_NOME, OWNER_EMAIL);
  const senhaHash = await hashSenha(OWNER_SENHA);
  await prisma.$transaction(async tx => {
    if (await tx.adminNeofrota.count({ where: { perfil: "owner" } }))
      throw Error("Já existe um owner.");
    await tx.adminNeofrota.create({ data: { ...dados, senhaHash, perfil: "owner" } });
  }, { isolationLevel: "Serializable" });
  console.log("Owner criado.");
}

criarOwner().catch(err => {
  console.error(err.code ? "Falha ao cadastrar owner: " + err.code : err.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
