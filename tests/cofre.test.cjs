const test = require("node:test");
const assert = require("node:assert/strict");
const Cofre = require("../web/js/cofre.js");

test("backup com senha: abre com a senha certa e recusa a errada", async () => {
  const dados = { contas: [{ id: "a", nome: "Nubank" }], lancamentos: [], obs: "ação 💸" };
  const b = await Cofre.criarBackup(dados, "senha forte 123");
  assert.equal(b.formato, "zinidtech-carteira-backup");
  assert.equal(b.kdf.iteracoes, 600000);
  assert.ok(!JSON.stringify(b).includes("Nubank"));
  assert.deepEqual(await Cofre.abrirBackup(b, "senha forte 123"), dados);
  await assert.rejects(Cofre.abrirBackup(b, "outra senha"), /senha/);
});

test("arquivo alterado ou de outro formato é recusado", async () => {
  const b = await Cofre.criarBackup({ contas: [], lancamentos: [] }, "12345678");
  const alterado = { ...b, dados: b.dados.slice(0, -4) + "AAAA" };
  await assert.rejects(Cofre.abrirBackup(alterado, "12345678"), /senha/);
  await assert.rejects(Cofre.abrirBackup({ ...b, kdf: { ...b.kdf, iteracoes: 10 } }, "12345678"), /formato/);
  await assert.rejects(Cofre.abrirBackup({ formato: "zinidtech-autenticador-backup" }, "x"), /formato/);
  assert.equal(Cofre.ehBackupCifrado({ contas: [] }), false);
});
