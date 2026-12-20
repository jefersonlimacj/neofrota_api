import type { Request, Response } from "express";
import jwt from "jsonwebtoken";

const nome = "__Secure-neofrota-conclusao";
const finalidade = "neofrota:conclusao-legada";

function limite() {
  return Date.parse(process.env.CONCLUSAO_LEGADA_ATE ?? "2027-02-01T00:00:00-03:00");
}

// O aplicativo antigo não envia Authorization. O cliente HTTP nativo mantém
// o cookie do login. O token não contém claims de autenticação da API geral.
export function emitirSessaoConclusao(res: Response, id: bigint, segredo: string) {
  const fim = limite();
  if (!(fim > Date.now())) return;
  const token = jwt.sign({ sub: String(id), exp: Math.floor(fim / 1000) }, segredo, {
    algorithm: "HS256", audience: finalidade,
  });
  res.cookie(nome, token, {
    httpOnly: true, secure: true, sameSite: "strict", path: "/graphql", expires: new Date(fim),
  });
}

export function motoristaDaConclusao(req: Request, segredo: string) {
  if (!(Date.now() < limite()) || req.headers.authorization !== undefined ||
      req.headers["x-neofrota-tela"] !== undefined || req.headers.origin) return;
  const token = req.headers.cookie?.split(";").map(c => c.trim())
    .find(c => c.startsWith(nome + "="))?.slice(nome.length + 1);
  if (!token) return;
  try {
    const claims = jwt.verify(token, segredo, { algorithms: ["HS256"], audience: finalidade });
    if (typeof claims !== "string" && claims.sub && /^[1-9]\d{0,18}$/.test(claims.sub))
      return BigInt(claims.sub);
  } catch {
    return;
  }
}
