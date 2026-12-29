require("ts-node/register/transpile-only");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { politicaAppMotorista, validarVersaoMotorista, atualizacaoObrigatoriaIOS } = require("../src/modulos/motorista/versaoApp");

test("iOS só exige atualização com loja configurada e build abaixo do mínimo", () => {
  const anterior = { ...process.env };
  const req = (build, plataforma = "ios") => ({ headers: {
    "x-neofrota-plataforma": plataforma, "x-neofrota-build": build,
  } });
  try {
    delete process.env.MOTORISTA_IOS_APP_STORE_ID;
    process.env.MOTORISTA_IOS_MIN_BUILD = "5";
    assert.doesNotThrow(() => validarVersaoMotorista(req("1")));
    process.env.MOTORISTA_IOS_APP_STORE_ID = "invalido";
    assert.equal(atualizacaoObrigatoriaIOS(req("1")), null);
    process.env.MOTORISTA_IOS_APP_STORE_ID = "123456789";
    delete process.env.MOTORISTA_IOS_MIN_BUILD;
    assert.equal(atualizacaoObrigatoriaIOS(req("1")), null);
    for (const minimo of ["0", "0.0", "abc", "1.2.3.4"]) {
      process.env.MOTORISTA_IOS_MIN_BUILD = minimo;
      assert.equal(atualizacaoObrigatoriaIOS(req("1")), null);
    }
    process.env.MOTORISTA_IOS_MIN_BUILD = "5.10";
    for (const build of [undefined, "abc", "4", "5.9.9"]) {
      assert.equal(atualizacaoObrigatoriaIOS(req(build)), "123456789");
      assert.throws(() => validarVersaoMotorista(req(build)), err =>
        err.extensions.code === "APP_UPDATE_REQUIRED" &&
        err.extensions.storeUrl === "https://apps.apple.com/app/id123456789");
    }
    for (const build of ["5.10", "5.10.0", "5.10.1", "6"]) {
      assert.equal(atualizacaoObrigatoriaIOS(req(build)), null);
      assert.doesNotThrow(() => validarVersaoMotorista(req(build)));
    }
    for (const plataforma of ["web", "development", "android"]) {
      assert.equal(atualizacaoObrigatoriaIOS(req("1", plataforma)), null);
    }
  } finally {
    for (const chave of ["MOTORISTA_IOS_MIN_BUILD", "MOTORISTA_IOS_APP_STORE_ID"]) {
      if (anterior[chave] === undefined) delete process.env[chave];
      else process.env[chave] = anterior[chave];
    }
  }
});

test("política Android aceita o mínimo, bloqueia builds anteriores e não bloqueia a web", () => {
  const anterior = process.env.MOTORISTA_ANDROID_MIN_VERSION_CODE;
  const req = build => ({ headers: { "x-neofrota-plataforma": "android", "x-neofrota-build": build } });
  try {
    delete process.env.MOTORISTA_ANDROID_MIN_VERSION_CODE;
    assert.equal(politicaAppMotorista().androidMinVersionCode, 0);
    assert.doesNotThrow(() => validarVersaoMotorista(req(undefined)));
    process.env.MOTORISTA_ANDROID_MIN_VERSION_CODE = "5";
    for (const build of [undefined, "", "4", "-1", "5.1", "abc"]) {
      assert.throws(() => validarVersaoMotorista(req(build)),
        err => err.extensions.code === "APP_UPDATE_REQUIRED" && err.extensions.storeUrl.startsWith("https://play.google.com/"));
    }
    for (const build of ["5", "6"]) assert.doesNotThrow(() => validarVersaoMotorista(req(build)));
    assert.doesNotThrow(() => validarVersaoMotorista({ headers: { "x-neofrota-plataforma": "web" } }));
    process.env.MOTORISTA_ANDROID_MIN_VERSION_CODE = "valor-invalido";
    assert.throws(politicaAppMotorista);
  } finally {
    if (anterior === undefined) delete process.env.MOTORISTA_ANDROID_MIN_VERSION_CODE;
    else process.env.MOTORISTA_ANDROID_MIN_VERSION_CODE = anterior;
  }
});
