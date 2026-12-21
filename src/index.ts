import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import express from "express";
import cors from "cors";
import { typeDefs } from "./graphql/typeDefs";
import { resolvers } from "./graphql/resolvers";
import { ProgramacaoDia } from "./api/programacaoFixo";
import cron from "node-cron";
import { enviarFoto, verificarOwner } from "./modulos/admin_neofrota/catalogo";

async function startServer() {
  const app = express();

  const server = new ApolloServer<any>({
    typeDefs,
    resolvers,
  });

  await server.start();

  app.use(
    "/graphql",
    cors({
      origin: [
        "http://localhost:5172",
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:8081",
        "http://127.0.0.1:8081",
        "http://187.77.253.131:5173",
        "http://187.77.253.131:5172",
        "https://app.neofrota.com",
        "https://neofrota.com",
        "https://app.neofrota.com.br",
        "https://acesso.neofrota.com.br",
        "https://acesso.neofrota.com",
        "https://motorista.neofrota.com",
        "https://neofrota.com.br",
      ],
      credentials: true,
    }),
  );
  app.put("/graphql/catalogo/:modeloId/:cor", verificarOwner,
    express.raw({ type: "image/png", limit: "5mb" }), enviarFoto);
  app.use(
    "/graphql",
    express.json(),
    expressMiddleware(server, {
      context: async ({ req }) => {
        return { req };
      },
    }),
  );

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get("/ping", (req, res) => {
    res.status(200).send("pong");
  });

  app.get("/programacao", async (req, res) => {
    try {
      const resultado = await ProgramacaoDia();
      res.status(200).json({
        mensagem: "Lista de Vouchers gerada com sucesso",
        totalGerado: resultado.length,
      });
    } catch (error) {
      console.error("Erro na rota /programacao:", error);
      res.status(500).json({
        mensagem: "Erro crítico ao gerar programação. Nenhum voucher salvo.",
      });
    }
  });

  await new Promise<any>((resolve) => {
    const httpServer = app.listen({ port: 4000 }, () => {
      console.log(`Server ready at http://localhost:4000/graphql`);
    });
    resolve({ server: httpServer });
  });
}

cron.schedule(
  "0 0 * * *",
  async () => {
    console.log("⏰ [CRON] Iniciando a rotina automática de Vouchers Fixos...");
    try {
      const resultado = await ProgramacaoDia();
      console.log(
        `✅ [CRON] Sucesso! Modelos processados: ${resultado.length}`,
      );
    } catch (error) {
      console.error(
        "❌ [CRON] Erro crítico ao gerar programação diária:",
        error,
      );
    }
  },
  {
    timezone: "America/Sao_Paulo",
  },
);

startServer().catch((err) => {
  console.error("Erro ao iniciar o servidor:", err);
});
