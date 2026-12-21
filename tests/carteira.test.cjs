const test = require("node:test");
const assert = require("node:assert/strict");
global.Dinheiro = require("../web/js/dinheiro.js");
const C = require("../web/js/carteira.js");

function comConta(tipo) {
  const e = C.estadoInicial();
  e.contas.push({ id: "nu", nome: "Nubank", banco: "Nubank", tipo: tipo || "corrente", saldoInicial: 100000 });
  e.contas.push({ id: "cx", nome: "Caixa", banco: "Caixa", tipo: "poupanca", saldoInicial: 0 });
  return e;
}

test("categoria automática pela palavra mais longa, sem acento, respeitando entrada e saída", () => {
  const e = C.estadoInicial();
  assert.equal(C.categorizar(e, "Compra no débito - Padaria São José", -1000), "alimentacao");
  assert.equal(C.categorizar(e, "MERCADO LIVRE*VENDEDOR", -5000), "compras"); // "mercado livre" ganha de "mercado"
  assert.equal(C.categorizar(e, "Supermercado Mateus", -5000), "mercado");
  assert.equal(C.categorizar(e, "PIX ENVIADO Equatorial Maranhao", -12000), "contas");
  assert.equal(C.categorizar(e, "SALARIO ZINIDTECH", 350000), "salario");
  assert.equal(C.categorizar(e, "Estorno Uber", 1500), "outras-entradas"); // regra de despesa não vale para entrada
  assert.equal(C.categorizar(e, "Timbó Materiais", -100), "outros"); // "tim" só como palavra inteira
  assert.equal(C.categorizar(e, "Pagamento de fatura", -90000), C.TRANSFERENCIA);
});

test("regra nova da pessoa e reaplicar sem mexer no que ela escolheu à mão", () => {
  const e = comConta();
  C.importar(e, "nu", [{ data: "2026-12-01", valor: -3000, descricao: "Barbearia do Zé", id: "" }, { data: "2026-12-02", valor: -2000, descricao: "Barbearia do Zé", id: "" }], "csv");
  assert.equal(e.lancamentos[0].categoria, "outros");
  e.lancamentos[1].categoria = "lazer";
  e.lancamentos[1].manual = true;
  e.regras.push({ id: "x", palavra: "Barbearia", categoria: "saude" });
  assert.equal(C.reaplicarRegras(e), 1);
  assert.deepEqual(e.lancamentos.map((l) => l.categoria), ["saude", "lazer"]);
  assert.equal(C.sugerirPalavra("COMPRA CARTAO 1234 BARBEARIA DO ZE"), "barbearia");
});

test("importar o mesmo extrato duas vezes não repete nada (com e sem código do banco)", () => {
  const e = comConta();
  const ofx = [{ data: "2026-12-03", valor: -4590, descricao: "Padaria", id: "f1" }, { data: "2026-12-05", valor: 350000, descricao: "Salário", id: "f2" }];
  assert.equal(C.importar(e, "nu", ofx, "ofx").novos, 2);
  const de_novo = C.importar(e, "nu", ofx.concat([{ data: "2026-12-06", valor: -100, descricao: "Café", id: "f3" }]), "ofx");
  assert.deepEqual([de_novo.novos, de_novo.repetidos], [1, 2]);

  const csv = [
    { data: "2026-12-07", valor: -500, descricao: "Pão", id: "" },
    { data: "2026-12-07", valor: -500, descricao: "Pão", id: "" }, // duas compras iguais no mesmo dia: as duas valem
  ];
  assert.equal(C.importar(e, "nu", csv, "csv").novos, 2);
  // Um extrato maior que cobre o anterior: só a terceira compra igual é nova.
  const r = C.importar(e, "nu", csv.concat([{ data: "2026-12-07", valor: -500, descricao: "PÃO", id: "" }]), "csv");
  assert.deepEqual([r.novos, r.repetidos], [1, 2]);
  // A mesma compra em outra conta não é repetida.
  assert.equal(C.importar(e, "cx", csv, "csv").novos, 2);
});

test("lançamento feito à mão não é duplicado quando o OFX chega depois", () => {
  const e = comConta();
  C.novoLancamento(e, { conta: "nu", data: "2026-12-03", valor: -4590, descricao: "Padaria" });
  const r = C.importar(e, "nu", [{ data: "2026-12-03", valor: -4590, descricao: "Padaria", id: "f1" }], "ofx");
  assert.deepEqual([r.novos, r.repetidos], [0, 1]);
});

test("saldos, transferência e resumo do mês com estorno", () => {
  const e = comConta();
  C.importar(e, "nu", [
    { data: "2026-12-01", valor: 300000, descricao: "Salario", id: "" },
    { data: "2026-12-02", valor: -10000, descricao: "Supermercado", id: "" },
    { data: "2026-12-03", valor: -5000, descricao: "Ifood", id: "" },
    { data: "2026-12-04", valor: 2000, descricao: "Estorno Supermercado", id: "" },
    { data: "2026-11-30", valor: -999, descricao: "Netflix", id: "" },
  ], "csv");
  // o estorno caiu em "outras entradas"; a pessoa muda para Mercado
  const estorno = e.lancamentos.find((l) => l.descricao.startsWith("Estorno"));
  estorno.categoria = "mercado";
  C.transferir(e, "nu", "cx", 50000, "2026-12-05");
  assert.equal(C.saldoConta(e, "nu"), 100000 + 300000 - 10000 - 5000 + 2000 - 999 - 50000);
  assert.equal(C.saldoConta(e, "cx"), 50000);
  assert.equal(C.saldoTotal(e), 100000 + 300000 - 10000 - 5000 + 2000 - 999);
  assert.equal(C.saldoConta(e, "nu", "2026-11-30"), 100000 - 999);
  const r = C.resumoMes(e, "2026-12");
  assert.equal(r.entradas, 300000); // a transferência não conta e o estorno abate o gasto
  assert.equal(r.gastos, 13000);
  assert.equal(r.resultado, 287000);
  assert.deepEqual(r.porCategoria, [{ categoria: "mercado", valor: 8000 }, { categoria: "alimentacao", valor: 5000 }]);
  assert.throws(() => C.transferir(e, "nu", "nu", 1, "2026-12-05"), /duas contas diferentes/);
});

test("orçamento do mês mostra o que já foi e o que falta", () => {
  const e = comConta();
  C.importar(e, "nu", [{ data: "2026-12-02", valor: -45000, descricao: "Supermercado", id: "" }, { data: "2026-12-03", valor: -9000, descricao: "Ifood", id: "" }], "csv");
  e.orcamentos = { mercado: 40000, alimentacao: 30000, inexistente: 1000 };
  const o = C.orcamentosDoMes(e, "2026-12");
  assert.equal(o.length, 2);
  assert.deepEqual(o[0], { categoria: "mercado", limite: 40000, gasto: 45000, falta: -5000, fracao: 1.125 });
  assert.equal(o[1].falta, 21000);
});

test("busca por texto, conta, categoria e valor", () => {
  const e = comConta();
  C.importar(e, "nu", [
    { data: "2026-11-02", valor: -4590, descricao: "Padaria São José", id: "" },
    { data: "2026-12-02", valor: -12000, descricao: "Farmácia Pague Menos", id: "" },
  ], "csv");
  C.importar(e, "cx", [{ data: "2026-12-03", valor: 5000, descricao: "Rendimento", id: "" }], "csv");
  assert.equal(C.filtrar(e, { mes: "2026-12" }).length, 2);
  assert.equal(C.filtrar(e, { texto: "sao jose", mes: "2026-12" }).length, 1); // texto procura em todos os meses
  assert.equal(C.filtrar(e, { texto: "saude" })[0].descricao, "Farmácia Pague Menos"); // pelo nome da categoria
  assert.equal(C.filtrar(e, { texto: "45 90" }).length, 1); // pelo valor
  assert.equal(C.filtrar(e, { conta: "cx" }).length, 1);
  assert.equal(C.filtrar(e, { tipo: "gastos" }).length, 2);
  assert.deepEqual(C.filtrar(e, {}).map((l) => l.data), ["2026-12-03", "2026-12-02", "2026-11-02"]);
});

test("planilha CSV em português, sem fórmula escondida", () => {
  const e = comConta();
  C.importar(e, "nu", [{ data: "2026-12-02", valor: -123456, descricao: '=HYPERLINK("x");"teste"', id: "" }], "csv");
  const csv = C.exportarCSV(e);
  assert.ok(csv.startsWith("\uFEFFData;Conta;Descrição;Categoria;Valor;Observação\r\n"));
  assert.match(csv, /02\/12\/2026;Nubank;"'=HYPERLINK\(""x""\);""teste""";Outros gastos;-1234,56;/);
});

test("backup de outro app ou estragado não entra, e o que é estranho é limpo", () => {
  assert.throws(() => C.limparEstado({ contas: "x" }), /formato/);
  assert.throws(() => C.limparEstado(null), /formato/);
  const e = C.limparEstado({
    contas: [{ id: "a", nome: "<b>Conta</b>", tipo: "hacker", saldoInicial: 1.5 }, { id: "../x" }],
    lancamentos: [
      { id: "l1", conta: "a", data: "2026-12-01", valor: -100, descricao: "ok", categoria: "nao-existe" },
      { id: "l2", conta: "zzz", data: "2026-12-01", valor: -100 },
      { id: "l3", conta: "a", data: "ontem", valor: -100 },
      { id: "l4", conta: "a", data: "2026-12-01", valor: 1.5 },
    ],
    orcamentos: { mercado: 10000, x: 5, alimentacao: -3 },
  });
  assert.equal(e.contas.length, 1);
  assert.equal(e.contas[0].tipo, "corrente");
  assert.equal(e.contas[0].saldoInicial, 0);
  assert.equal(e.contas[0].nome, "<b>Conta</b>"); // texto guardado como texto; a tela sempre escapa
  assert.deepEqual(e.lancamentos.map((l) => [l.id, l.categoria]), [["l1", "outros"]]);
  assert.deepEqual(e.orcamentos, { mercado: 10000 });
  assert.ok(e.categorias.some((c) => c.id === C.TRANSFERENCIA));
});
