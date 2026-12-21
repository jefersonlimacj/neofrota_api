"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const server_1 = require("@apollo/server");
const express5_1 = require("@as-integrations/express5");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const typeDefs_1 = require("./graphql/typeDefs");
const resolvers_1 = require("./graphql/resolvers");
const programacaoFixo_1 = require("./api/programacaoFixo");
const node_cron_1 = __importDefault(require("node-cron"));
const catalogo_1 = require("./modulos/admin_neofrota/catalogo");
async function startServer() {
    const app = (0, express_1.default)();
    const server = new server_1.ApolloServer({
        typeDefs: typeDefs_1.typeDefs,
        resolvers: resolvers_1.resolvers,
    });
    await server.start();
    app.use("/graphql", (0, cors_1.default)({
        origin: [
            "http://localhost:5173",
            "http://localhost:5174",
            "http://localhost:8081",
            "http://127.0.0.1:8081",
            "http://187.77.253.131:5173",
            "https://app.neofrota.com",
            "https://neofrota.com",
            "https://app.neofrota.com.br",
            "https://acesso.neofrota.com.br",
            "https://acesso.neofrota.com",
            "https://neofrota.com.br",
        ],
        credentials: true,
    }));
    app.put("/graphql/catalogo/:modeloId/:cor", catalogo_1.verificarOwner, express_1.default.raw({ type: "image/png", limit: "5mb" }), catalogo_1.enviarFoto);
    app.use("/graphql", express_1.default.json(), (0, express5_1.expressMiddleware)(server, {
        context: async ({ req }) => {
            return { req };
        },
    }));
    app.use(express_1.default.json());
    app.use(express_1.default.urlencoded({ extended: true }));
    app.get("/ping", (req, res) => {
        res.status(200).send("pong");
    });
    app.get("/programacao", async (req, res) => {
        try {
            const resultado = await (0, programacaoFixo_1.ProgramacaoDia)();
            res.status(200).json({
                mensagem: "Lista de Vouchers gerada com sucesso",
                totalGerado: resultado.length,
            });
        }
        catch (error) {
            console.error("Erro na rota /programacao:", error);
            res.status(500).json({
                mensagem: "Erro crítico ao gerar programação. Nenhum voucher salvo.",
            });
        }
    });
    await new Promise((resolve) => {
        const httpServer = app.listen({ port: 4000 }, () => {
            console.log(`Server ready at http://localhost:4000/graphql`);
        });
        resolve({ server: httpServer });
    });
}
node_cron_1.default.schedule("0 0 * * *", async () => {
    console.log("⏰ [CRON] Iniciando a rotina automática de Vouchers Fixos...");
    try {
        const resultado = await (0, programacaoFixo_1.ProgramacaoDia)();
        console.log(`✅ [CRON] Sucesso! Modelos processados: ${resultado.length}`);
    }
    catch (error) {
        console.error("❌ [CRON] Erro crítico ao gerar programação diária:", error);
    }
}, {
    timezone: "America/Sao_Paulo",
});
startServer().catch((err) => {
    console.error("Erro ao iniciar o servidor:", err);
});
