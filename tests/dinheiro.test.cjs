const test = require("node:test");
const assert = require("node:assert/strict");
const D = require("../web/js/dinheiro.js");

test("lê valores escritos do jeito brasileiro e do jeito americano", () => {
  assert.equal(D.lerValor("1.234,56"), 123456);
  assert.equal(D.lerValor("1234.56"), 123456);
  assert.equal(D.lerValor("1,234.56"), 123456);
  assert.equal(D.lerValor("R$ 7"), 700);
  assert.equal(D.lerValor("0,5"), 50);
  assert.equal(D.lerValor("1.234"), 123400);
  assert.equal(D.lerValor("45.9"), 4590);
});

test("entende sinais de saída", () => {
  assert.equal(D.lerValor("-R$ 10,00"), -1000);
  assert.equal(D.lerValor("(10,00)"), -1000);
  assert.equal(D.lerValor("10,00-"), -1000);
  assert.equal(D.lerValor("10,00 D"), -1000);
  assert.equal(D.lerValor("10,00 C"), 1000);
  assert.equal(D.lerValor("−45,90"), -4590);
  assert.equal(D.lerValor(-12.5), -1250);
});

test("recusa o que não é valor", () => {
  for (const s of ["", "abc", "12a", "R$", null, undefined, "1,2,3x"]) assert.equal(D.lerValor(s), null, String(s));
});

test("formata em reais", () => {
  assert.equal(D.formatar(123456), "R$ 1.234,56");
  assert.equal(D.formatar(-5), "−R$ 0,05");
  assert.equal(D.formatar(100, { sinal: true }), "+R$ 1,00");
  assert.equal(D.formatar(123456789), "R$ 1.234.567,89");
  assert.equal(D.paraCampo(-1990), "19,90");
});
