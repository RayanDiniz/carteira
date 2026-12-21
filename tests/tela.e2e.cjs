// Teste de tela no Electron: abre web/index.html, usa o app como uma pessoa usaria e confere o resultado.
// Uso: npm run test:tela   (no Linux sem tela: xvfb-run -a npm run test:tela)
// Com CAPTURAS=pasta, salva capturas de tela 1080 x 2160 para a Play Store.
const { app, BrowserWindow } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

const PAGINA = path.join(__dirname, "..", "web", "index.html");
const CAPTURAS = process.env.CAPTURAS || "";
let falhas = 0, ok = 0;

function confere(cond, texto) {
  if (cond) { ok++; console.log("ok  " + texto); }
  else { falhas++; console.log("ERRO " + texto); }
}

const OFX = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
CHARSET:1252

<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><CURDEF>BRL
<BANKACCTFROM><BANKID>0260<BRANCHID>0001<ACCTID>99887-1<ACCTTYPE>CHECKING</BANKACCTFROM>
<BANKTRANLIST>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>MES05<TRNAMT>4200.00<FITID>f1<MEMO>SALARIO ZINIDTECH
</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>MES06<TRNAMT>-389.70<FITID>f2<MEMO>Supermercado Mateus
</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>MES07<TRNAMT>-62.90<FITID>f3<MEMO>Ifood *Restaurante
</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>MES08<TRNAMT>-210.00<FITID>f4<MEMO>Posto Ipiranga
</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>MES09<TRNAMT>-189.35<FITID>f5<MEMO>PIX Equatorial Maranhao
</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>MES10<TRNAMT>-55.90<FITID>f6<MEMO>Netflix.com
</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>MES11<TRNAMT>-48.00<FITID>f7<MEMO>Barbearia do Ze
</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>MES12<TRNAMT>-1200.00<FITID>f8<MEMO>Aluguel apartamento
</STMTTRN>
</BANKTRANLIST>
<LEDGERBAL><BALAMT>3044.15<DTASOF>MES12</LEDGERBAL>
</STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;

const CSV = "date,title,amount\nDIA03,Spotify,21.90\nDIA04,Mercado Livre *Loja,159.90\nDIA05,Drogasil,47.30\nDIA05,Drogasil,47.30\n";

app.commandLine.appendSwitch("lang", "pt-BR");
if (CAPTURAS) app.commandLine.appendSwitch("force-device-scale-factor", "3"); // 360 x 720 vira 1080 x 2160
// Perfil novo a cada execução: o teste começa sempre sem dados.
app.setPath("userData", fs.mkdtempSync(path.join(require("node:os").tmpdir(), "carteira-teste-")));

app.whenReady().then(async () => {
  const janela = new BrowserWindow({
    width: 412, height: 860, show: false, backgroundColor: "#101114",
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  const erros = [];
  janela.webContents.on("console-message", (e) => { if (e.level === "error") erros.push(e.message); });
  await janela.loadFile(PAGINA);
  const js = (codigo) => janela.webContents.executeJavaScript(`(async () => { ${codigo} })()`);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const texto = (id) => js(`return document.getElementById(${JSON.stringify(id)}).textContent`);
  const visivel = (id) => js(`const el = document.getElementById(${JSON.stringify(id)}); if (!el || el.closest('[hidden]')) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0`);
  const clica = (id) => js(`document.getElementById(${JSON.stringify(id)}).click()`);
  async function captura(nome) {
    if (!CAPTURAS) return;
    fs.mkdirSync(CAPTURAS, { recursive: true });
    await espera(900); // espera a animação da folha e o próximo quadro
    janela.webContents.invalidate();
    await espera(300);
    const img = await janela.webContents.capturePage();
    fs.writeFileSync(path.join(CAPTURAS, nome + ".png"), img.toPNG());
  }
  if (CAPTURAS) {
    janela.setContentSize(360, 720);
    janela.webContents.setZoomFactor(1);
    await janela.webContents.insertCSS("* { scrollbar-width: none !important; } ::-webkit-scrollbar { display: none; } .zt-aviso { display: none !important; } .lancamento.novo { border-color: transparent !important; background: var(--zt-painel) !important; }");
  }

  const agora = new Date();
  const mesAtual = agora.getFullYear() + String(agora.getMonth() + 1).padStart(2, "0");
  const mesIso = mesAtual.slice(0, 4) + "-" + mesAtual.slice(4);

  // 1. Primeira vez
  confere(await visivel("boas-vindas"), "primeira vez mostra as boas-vindas");
  confere(!(await visivel("novo-lancamento")), "sem conta, não há botão de lançamento");

  // 2. Criar conta
  await clica("vazio-conta");
  confere(await visivel("folha-conta"), "abre a folha de nova conta");
  await js(`document.getElementById("form-conta").requestSubmit()`);
  confere((await texto("c-erro")).includes("nome"), "conta sem nome mostra erro");
  await js(`c = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }; window.c = c;
    c("c-nome", "Nubank"); c("c-banco", "Nubank"); c("c-tipo", "corrente"); c("c-saldo", "100,00");
    document.getElementById("form-conta").requestSubmit();`);
  confere(!(await visivel("folha-conta")), "salva a conta e fecha a folha");
  confere((await texto("saldo-total")) === "R$ 100,00", "saldo total começa com o saldo inicial");

  // 3. Importar OFX (o arquivo é entregue direto, como se tivesse sido escolhido)
  await clica("abrir-importar");
  confere(await visivel("folha-importar"), "abre a importação");
  const ofx = OFX.replace(/MES(\d\d)/g, (_, d) => mesAtual + d);
  await js(`window.__carteira.processarArquivo("extrato.ofx", ${JSON.stringify(ofx)})`);
  confere(await visivel("passo-conferir"), "OFX vai direto para a conferência");
  confere((await texto("i-resumo")) === "8 lançamentos novos", "conferência mostra 8 novos");
  confere(await visivel("i-ajuste-linha"), "oferece ajustar o saldo pelo saldo do banco");
  confere(await js(`return document.getElementById("i-ajustar").checked`), "ajuste vem marcado numa conta vazia");
  await captura("captura-3-importar");
  await clica("i-confirmar");
  confere(!(await visivel("folha-importar")), "importa e fecha");
  confere(await visivel("tela-extrato"), "depois de importar, mostra o extrato da conta");
  confere((await js(`return document.querySelectorAll("#lista-extrato .lancamento").length`)) === 8, "extrato lista os 8 lançamentos");
  confere((await js(`return window.__carteira.estado().contas[0].saldoInicial`)) === 100000, "saldo inicial ajustado para R$ 1.000,00, para bater com o banco");

  // 4. Importar o mesmo extrato de novo não repete
  await clica("abrir-importar");
  await js(`window.__carteira.processarArquivo("extrato.ofx", ${JSON.stringify(ofx)})`);
  confere((await texto("i-resumo")) === "Tudo já estava no app", "segunda importação do mesmo OFX não tem nada novo");
  confere(await js(`return document.getElementById("i-confirmar").disabled`), "botão de importar fica desligado");
  await js(`document.querySelector("#folha-importar [data-fechar]").click()`);

  // 5. Resumo
  await clica("aba-resumo");
  confere((await texto("saldo-total")) === "R$ 3.044,15", "saldo total bate com o do banco: " + (await texto("saldo-total")));
  confere((await texto("mes-entradas")) === "R$ 4.200,00", "entradas do mês");
  confere((await texto("mes-gastos")) === "R$ 2.155,85", "gastos do mês: " + (await texto("mes-gastos")));
  const cats = await js(`return [...document.querySelectorAll("#barras-categorias .barra-nome")].map((x) => x.textContent)`);
  confere(cats[0] === "Moradia" && cats.includes("Mercado") && cats.includes("Assinaturas") && cats.includes("Contas da casa"), "gastos por categoria automáticos: " + cats.join(", "));
  confere(cats.includes("Outros gastos"), "o que não tem regra vai para Outros gastos");

  // 6. Orçamento
  await clica("definir-orcamento");
  await js(`const el = document.getElementById("orc-mercado"); el.value = "300"; el.dispatchEvent(new Event("change", { bubbles: true }));
            const a = document.getElementById("orc-alimentacao"); a.value = "500,00"; a.dispatchEvent(new Event("change", { bubbles: true }));`);
  await js(`document.querySelector("#folha-orcamento [data-fechar]").click()`);
  const orc = await js(`return [...document.querySelectorAll("#barras-orcamento .barra-sub")].map((x) => x.textContent)`);
  confere(orc[0] === "Passou R$ 89,70 do limite" && orc[1] === "Ainda pode gastar R$ 437,10", "orçamento mostra o que passou e o que falta: " + orc.join(" | "));
  await captura("captura-1-resumo");

  // 7. Mudar a categoria e lembrar a regra
  await clica("aba-extrato");
  await js(`[...document.querySelectorAll("#lista-extrato .lancamento")].find((b) => b.textContent.includes("Barbearia")).click()`);
  confere(await visivel("folha-lancamento"), "abre o lançamento para editar");
  await js(`window.c("l-categoria", "saude")`);
  confere(await visivel("campo-lembrar"), "trocar a categoria oferece lembrar a palavra");
  confere((await js(`return document.getElementById("l-palavra").value`)) === "barbearia", "palavra sugerida é barbearia");
  await js(`document.getElementById("form-lancamento").requestSubmit()`);
  confere(await js(`return window.__carteira.estado().regras.some((r) => r.palavra === "barbearia" && r.categoria === "saude")`), "regra barbearia → Saúde criada");

  // 8. Lançamento manual com categoria sugerida pela descrição
  await clica("novo-lancamento");
  await js(`window.c("l-valor", "12,50"); window.c("l-descricao", "Padaria da esquina");`);
  confere((await js(`return document.getElementById("l-categoria").value`)) === "alimentacao", "descrição Padaria sugere Alimentação");
  await js(`document.getElementById("form-lancamento").requestSubmit()`);
  confere(await js(`return window.__carteira.estado().lancamentos.some((l) => l.descricao === "Padaria da esquina" && l.valor === -1250 && l.categoria === "alimentacao")`), "gasto manual salvo em centavos com a categoria");

  // 9. Cartão de crédito por CSV (valores positivos, inverter), com nova conta criada no meio
  await clica("abrir-importar");
  await js(`window.c("i-conta", "__nova")`);
  const csv = CSV.replace(/DIA(\d\d)/g, (_, d) => mesIso + "-" + d);
  await js(`window.__carteira.processarArquivo("fatura.csv", ${JSON.stringify(csv)})`);
  confere(await visivel("folha-conta"), "escolher Nova conta abre o cadastro antes de conferir");
  await js(`window.c("c-nome", "Cartão Nubank"); window.c("c-tipo", "cartao"); document.getElementById("form-conta").requestSubmit();`);
  confere(await visivel("passo-colunas"), "CSV mostra as colunas para conferir");
  confere((await js(`return [document.getElementById("i-col-data").value, document.getElementById("i-col-descricao").value, document.getElementById("i-col-valor").value].join()`)) === "0,1,2", "colunas adivinhadas (date, title, amount)");
  await js(`const i = document.getElementById("i-inverter"); i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true }));`);
  confere((await texto("i-resumo")) === "4 lançamentos novos", "as duas compras iguais no mesmo dia entram as duas");
  await captura("_csv");
  await clica("i-confirmar");
  const cartao = await js(`const e = window.__carteira.estado(); const c = e.contas.find((x) => x.tipo === "cartao"); return e.lancamentos.filter((l) => l.conta === c.id).map((l) => l.valor + ":" + l.categoria).sort().join()`);
  confere(cartao === "-15990:compras,-2190:assinaturas,-4730:saude,-4730:saude", "compras do cartão ficam negativas e com categoria: " + cartao);

  // 10. Transferência entre contas não conta como gasto
  const gastosAntes = await js(`return window.Carteira.resumoMes(window.__carteira.estado(), "${mesIso}").gastos`);
  await clica("novo-lancamento");
  await js(`document.querySelector('#tipo-lancamento [data-tipo="transferencia"]').click()`);
  confere(await visivel("campo-destino"), "transferência pede a conta de destino");
  await js(`const e = window.__carteira.estado(); window.c("l-valor", "276,40"); window.c("l-conta", e.contas[0].id); window.c("l-destino", e.contas[1].id); window.c("l-descricao", "Pagamento da fatura");
            document.getElementById("form-lancamento").requestSubmit();`);
  const gastosDepois = await js(`return window.Carteira.resumoMes(window.__carteira.estado(), "${mesIso}").gastos`);
  confere(gastosAntes === gastosDepois, "transferência não muda os gastos do mês");
  confere((await js(`const e = window.__carteira.estado(); return window.Carteira.saldoConta(e, e.contas[1].id)`)) === 0, "a fatura do cartão foi zerada pela transferência");

  // 11. Busca e filtro
  await clica("aba-extrato");
  await js(`window.c("filtro-conta", ""); window.c("busca", "drogasil");`);
  await espera(250);
  confere((await js(`return document.querySelectorAll("#lista-extrato .lancamento").length`)) === 2, "busca acha as duas compras da Drogasil");
  await js(`window.c("busca", "");`);
  await espera(250);
  await js(`window.c("filtro-categoria", "assinaturas")`);
  confere((await js(`return document.querySelectorAll("#lista-extrato .lancamento").length`)) === 2, "filtro de categoria mostra Netflix e Spotify");
  await js(`window.c("filtro-categoria", "")`);
  await captura("captura-2-extrato");

  // 12. Apagar com desfazer
  const total = await js(`return window.__carteira.estado().lancamentos.length`);
  await js(`document.querySelector("#lista-extrato .lancamento").click()`);
  await clica("l-apagar");
  confere((await js(`return window.__carteira.estado().lancamentos.length`)) < total, "apagar tira o lançamento");
  await js(`document.querySelector(".zt-aviso button").click()`);
  confere((await js(`return window.__carteira.estado().lancamentos.length`)) === total, "Desfazer devolve o lançamento");

  // 13. Regras
  await clica("abrir-opcoes");
  await clica("op-categorias");
  confere(await visivel("folha-categorias"), "abre categorias e regras");
  await js(`window.c("busca-regras", "barbearia")`);
  confere((await js(`return document.querySelectorAll("#lista-regras [data-apagar-regra]").length`)) === 1, "busca de regras acha a barbearia");
  await js(`document.querySelector("#folha-categorias [data-fechar]").click()`);

  // 14. Contas
  await clica("aba-contas");
  confere((await js(`return document.querySelectorAll("#lista-contas .conta-item").length`)) === 2, "aba Contas lista as duas contas");
  await captura("_contas");

  // 15. Planilha e backup (conteúdo gerado; salvar arquivo é do sistema)
  const planilha = await js(`return window.Carteira.exportarCSV(window.__carteira.estado())`);
  confere(planilha.includes("Supermercado Mateus;Mercado;-389,70"), "planilha CSV com valores em reais");
  const restaurado = await js(`const b = await window.Cofre.criarBackup(window.__carteira.estado(), "senha-de-teste"); const d = await window.Cofre.abrirBackup(b, "senha-de-teste"); return window.Carteira.limparEstado(d).lancamentos.length`);
  confere(restaurado === total, "backup com senha volta com todos os lançamentos");

  // 16. Dados continuam depois de recarregar
  await janela.webContents.reload();
  await espera(600);
  confere((await js(`return window.__carteira.estado().lancamentos.length`)) === total, "dados continuam depois de fechar e abrir");
  confere(!(await visivel("boas-vindas")), "com dados, não mostra boas-vindas");

  // 17. Tela estreita (360 px) não estoura na horizontal
  janela.setContentSize(360, 720);
  await espera(300);
  for (const aba of ["aba-resumo", "aba-extrato", "aba-contas"]) {
    await clica(aba);
    confere(await js(`const c = document.getElementById("conteudo"); return c.scrollWidth <= c.clientWidth + 1`), "sem rolagem lateral em 360 px: " + aba);
  }

  confere(erros.length === 0, "sem erros no console" + (erros.length ? ": " + [...new Set(erros)].slice(0, 3).join(" | ") : ""));
  console.log(`\n${ok} ok, ${falhas} com erro`);
  app.exit(falhas ? 1 : 0);
});
