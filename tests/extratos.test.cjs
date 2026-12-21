const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../web/js/extratos.js");

const OFX_SGML = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
ENCODING:USASCII
CHARSET:1252

<OFX>
<SIGNONMSGSRSV1><SONRS><STATUS><CODE>0<SEVERITY>INFO</STATUS><LANGUAGE>POR</SONRS></SIGNONMSGSRSV1>
<BANKMSGSRSV1><STMTTRNRS><STMTRS><CURDEF>BRL
<BANKACCTFROM><BANKID>0260<BRANCHID>0001<ACCTID>1234567-8<ACCTTYPE>CHECKING</BANKACCTFROM>
<BANKTRANLIST><DTSTART>20261201<DTEND>20261220
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261203000000[-3:BRT]<TRNAMT>-45.90<FITID>abc-1<MEMO>Compra no débito - Padaria São José
</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261205<TRNAMT>3500.00<FITID>abc-2<NAME>SALARIO ZINIDTECH
</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261210<TRNAMT>-120,00<FITID>abc-3<MEMO>PIX ENVIADO Equatorial Maranhao &amp; Cia
</STMTTRN>
</BANKTRANLIST>
<LEDGERBAL><BALAMT>3334.10<DTASOF>20261220</LEDGERBAL>
</STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;

const OFX_XML = `<?xml version="1.0" encoding="UTF-8"?><?OFX OFXHEADER="200" VERSION="211"?>
<OFX><CREDITCARDMSGSRSV1><CCSTMTTRNRS><CCSTMTRS><CURDEF>BRL</CURDEF><CCACCTFROM><ACCTID>5555</ACCTID></CCACCTFROM>
<BANKTRANLIST><STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20261202</DTPOSTED><TRNAMT>-39.90</TRNAMT><FITID>n1</FITID><MEMO>Netflix.com</MEMO></STMTTRN>
<STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20261204</DTPOSTED><TRNAMT>-89.00</TRNAMT><FITID>n2</FITID><MEMO>Uber *Trip</MEMO></STMTTRN></BANKTRANLIST>
<LEDGERBAL><BALAMT>-128.90</BALAMT><DTASOF>20261220</DTASOF></LEDGERBAL></CCSTMTRS></CCSTMTTRNRS></CREDITCARDMSGSRSV1></OFX>`;

test("lê OFX 1.x (SGML), com tags sem fechar, vírgula decimal e entidades", () => {
  const r = E.lerOFX(OFX_SGML);
  assert.equal(r.conta.banco, "0260");
  assert.equal(r.conta.numero, "1234567-8");
  assert.equal(r.conta.tipo, "corrente");
  assert.equal(r.transacoes.length, 3);
  assert.deepEqual(r.transacoes[0], { data: "2026-12-03", valor: -4590, descricao: "Compra no débito - Padaria São José", id: "abc-1" });
  assert.equal(r.transacoes[1].valor, 350000);
  assert.equal(r.transacoes[1].descricao, "SALARIO ZINIDTECH");
  assert.equal(r.transacoes[2].valor, -12000);
  assert.match(r.transacoes[2].descricao, /& Cia$/);
  assert.deepEqual(r.saldo, { valor: 333410, data: "2026-12-20" });
});

test("lê OFX 2.x (XML) de cartão de crédito", () => {
  const r = E.lerOFX(OFX_XML);
  assert.equal(r.conta.tipo, "cartao");
  assert.equal(r.transacoes.length, 2);
  assert.equal(r.transacoes[1].descricao, "Uber *Trip");
  assert.equal(r.saldo.valor, -12890);
});

test("arquivo em Windows-1252 vira texto certo", () => {
  const bytes = Uint8Array.from([0x50, 0x61, 0x64, 0x61, 0x72, 0x69, 0x61, 0x20, 0x53, 0xe3, 0x6f]); // "Padaria São" em Latin-1
  assert.equal(E.decodificar(bytes), "Padaria São");
  assert.equal(E.decodificar(new TextEncoder().encode("\uFEFFAção")), "Ação");
});

test("recusa arquivo que não é OFX", () => {
  assert.throws(() => E.lerOFX("Data;Valor\n01/12/2026;10"), /não é um OFX/);
});

test("datas: dia/mês/ano, ano-mês-dia e datas impossíveis", () => {
  assert.equal(E.lerData("31/12/2026"), "2026-12-31");
  assert.equal(E.lerData("05/01/26"), "2026-01-05");
  assert.equal(E.lerData("2026-02-28"), "2026-02-28");
  assert.equal(E.lerData("20261231"), "2026-12-31");
  assert.equal(E.lerData("31/02/2026"), null);
  assert.equal(E.lerData("12/31/2026", "mda"), "2026-12-31");
  assert.equal(E.adivinharFormatoData(["12/31/2026", "01/15/2026"]), "mda");
  assert.equal(E.adivinharFormatoData(["05/01/2026", "20/01/2026"]), "dma");
});

test("CSV do jeito Nubank conta (vírgula, cabeçalho Data,Valor,Identificador,Descrição)", () => {
  const csv = 'Data,Valor,Identificador,Descrição\n01/12/2026,-45.90,a1,"Compra no débito - Mercado Mateus, filial 2"\n02/12/2026,1500.00,a2,Transferência recebida pelo Pix\n';
  const linhas = E.lerCSV(csv);
  assert.equal(E.adivinharSeparador(csv), ",");
  const mapa = E.adivinharColunas(linhas);
  assert.deepEqual([mapa.data, mapa.valor, mapa.descricao], [0, 1, 3]);
  const r = E.transacoesDoCSV(linhas, mapa);
  assert.equal(r.transacoes.length, 2);
  assert.equal(r.transacoes[0].descricao, "Compra no débito - Mercado Mateus, filial 2");
  assert.equal(r.transacoes[0].valor, -4590);
});

test("CSV com linhas antes do cabeçalho, ponto e vírgula, saldo e colunas de crédito e débito", () => {
  const csv = "Extrato conta corrente\nAgência 1234 Conta 5678\n\nData;Histórico;Crédito (R$);Débito (R$);Saldo (R$)\n" +
    "01/12/2026;SALDO ANTERIOR;;;1.000,00\n03/12/2026;PIX RECEBIDO JOAO;250,00;;1.250,00\n04/12/2026;FARMACIA PAGUE MENOS;;-35,50;1.214,50\n";
  const linhas = E.lerCSV(csv);
  const mapa = E.adivinharColunas(linhas);
  assert.equal(mapa.linhaCabecalho, 2); // as linhas vazias não contam
  assert.equal(mapa.valor, -1);
  assert.deepEqual([mapa.entrada, mapa.saida, mapa.descricao], [2, 3, 1]);
  const r = E.transacoesDoCSV(linhas, mapa);
  assert.deepEqual(r.transacoes.map((t) => t.valor), [25000, -3550]);
  assert.equal(r.ignoradas, 1);
});

test("CSV de cartão com valores positivos e a opção de inverter o sinal", () => {
  const csv = "date,title,amount\n2026-12-01,Spotify,21.90\n2026-12-02,Ifood *Restaurante,58.00\n2026-12-03,Pagamento recebido,-500.00\n";
  const linhas = E.lerCSV(csv);
  const mapa = E.adivinharColunas(linhas);
  const r = E.transacoesDoCSV(linhas, { ...mapa, inverter: true });
  assert.deepEqual(r.transacoes.map((t) => t.valor), [-2190, -5800, 50000]);
});

test("CSV sem cabeçalho: acha data, descrição e valor pelo conteúdo", () => {
  const linhas = E.lerCSV("15/12/2026;Posto Ipiranga;-200,00\n16/12/2026;Padaria;-12,00\n");
  const mapa = E.adivinharColunas(linhas);
  assert.deepEqual([mapa.linhaCabecalho, mapa.data, mapa.descricao, mapa.valor], [-1, 0, 1, 2]);
  assert.equal(E.transacoesDoCSV(linhas, mapa).transacoes.length, 2);
});

test("aspas com aspas dentro e quebra de linha dentro da célula", () => {
  const linhas = E.lerCSV('a;"b ""c"" d";"e\nf"\n1;2;3', ";");
  assert.deepEqual(linhas, [["a", 'b "c" d', "e\nf"], ["1", "2", "3"]]);
});
