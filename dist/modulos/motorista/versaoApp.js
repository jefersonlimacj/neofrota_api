"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.politicaAppMotorista = politicaAppMotorista;
exports.atualizacaoObrigatoriaIOS = atualizacaoObrigatoriaIOS;
exports.validarVersaoMotorista = validarVersaoMotorista;
const graphql_1 = require("graphql");
function politicaAppMotorista() {
    const valor = process.env.MOTORISTA_ANDROID_MIN_VERSION_CODE ?? "0";
    if (!/^\d+$/.test(valor) || !Number.isSafeInteger(Number(valor)) || Number(valor) > 2100000000) {
        throw new Error("Configure MOTORISTA_ANDROID_MIN_VERSION_CODE com um inteiro positivo ou zero.");
    }
    return {
        androidMinVersionCode: Number(valor),
        androidUrl: "https://play.google.com/store/apps/details?id=com.neolabs.neofrotamotorista",
    };
}
function partesBuildIOS(valor) {
    if (typeof valor !== "string" || !/^\d+(?:\.\d+){0,2}$/.test(valor))
        return null;
    const partes = valor.split(".").map(Number);
    return partes.every(Number.isSafeInteger) ? partes : null;
}
// Sem uma versão publicada e um mínimo válido, o iPhone permanece liberado.
function atualizacaoObrigatoriaIOS(req) {
    if (req.headers["x-neofrota-plataforma"] !== "ios")
        return null;
    const id = process.env.MOTORISTA_IOS_APP_STORE_ID?.trim();
    const minimo = partesBuildIOS(process.env.MOTORISTA_IOS_MIN_BUILD?.trim());
    if (!id || !/^[1-9]\d*$/.test(id) || !minimo?.some(n => n > 0))
        return null;
    const instalado = partesBuildIOS(req.headers["x-neofrota-build"]);
    if (instalado) {
        for (let i = 0; i < 3; i++) {
            const diferenca = (instalado[i] ?? 0) - (minimo[i] ?? 0);
            if (diferenca > 0)
                return null;
            if (diferenca < 0)
                return id;
        }
        return null;
    }
    return id;
}
function validarVersaoMotorista(req) {
    const id = atualizacaoObrigatoriaIOS(req);
    if (id) {
        throw new graphql_1.GraphQLError("Atualize o NeoFrota Motorista na App Store para continuar.", {
            extensions: { code: "APP_UPDATE_REQUIRED", storeUrl: `https://apps.apple.com/app/id${id}` },
        });
    }
    if (req.headers["x-neofrota-plataforma"] !== "android")
        return;
    const { androidMinVersionCode, androidUrl } = politicaAppMotorista();
    const build = req.headers["x-neofrota-build"];
    if (androidMinVersionCode > 0 &&
        (typeof build !== "string" || !/^\d+$/.test(build) || Number(build) < androidMinVersionCode)) {
        throw new graphql_1.GraphQLError("Atualize o NeoFrota Motorista na Play Store para continuar.", {
            extensions: { code: "APP_UPDATE_REQUIRED", storeUrl: androidUrl },
        });
    }
}
