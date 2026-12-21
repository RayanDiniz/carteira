// Leitura de extratos bancários em arquivo: OFX (o "Money" que quase todo banco exporta) e CSV (planilha).
// Não usa internet nem login no banco: a pessoa baixa o extrato no app ou site do banco e abre aqui.
// Sem tela; usado pelo app (window.Extratos) e pelos testes (require).
(function (raiz) {
  "use strict";

  const D = raiz.Dinheiro || (typeof require !== "undefined" ? require("./dinheiro.js") : null);

  // ---------- Texto do arquivo ----------
  // Bancos brasileiros ainda geram muito arquivo em Windows-1252 (Latin-1). Tenta UTF-8 primeiro.
  function decodificar(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let texto;
    try {
      texto = new TextDecoder("utf-8", { fatal: true }).decode(b);
    } catch (e) {
      texto = new TextDecoder("windows-1252").decode(b);
    }
    return texto.replace(/^\uFEFF/, "");
  }

  // ---------- Datas ----------
  function dataValida(a, m, d) {
    if (!(a >= 1970 && a <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
    const dt = new Date(Date.UTC(a, m - 1, d));
    if (dt.getUTCMonth() !== m - 1) return null;
    return a + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  }

  // Formatos: "dma" (31/12/2026, 31-12-26), "amd" (2026-12-31, 20261231), "mda" (12/31/2026). Devolve "AAAA-MM-DD" ou null.
  function lerData(texto, formato) {
    const s = String(texto == null ? "" : texto).trim();
    let m = s.match(/^(\d{4})(\d{2})(\d{2})/); // OFX e AAAAMMDD
    if (m && (!formato || formato === "amd")) return dataValida(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (m) return dataValida(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})\b/);
    if (m) {
      let a = +m[3];
      if (a < 100) a += 2000;
      return formato === "mda" ? dataValida(a, +m[1], +m[2]) : dataValida(a, +m[2], +m[1]);
    }
    return null;
  }

  // Descobre o formato olhando várias datas: se alguma tem o primeiro número > 12, é dia/mês.
  function adivinharFormatoData(textos) {
    let dma = 0, mda = 0;
    for (const t of textos) {
      const m = String(t || "").trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/);
      if (!m) continue;
      if (+m[1] > 12) dma++;
      if (+m[2] > 12) mda++;
    }
    return mda > 0 && dma === 0 ? "mda" : "dma";
  }

  // ---------- OFX ----------
  function ehOFX(texto) {
    return /OFXHEADER|<OFX>/i.test(String(texto).slice(0, 2000));
  }

  function tag(bloco, nome) {
    // OFX 1.x (SGML) não fecha as tags simples: <TRNAMT>-10.00 e a linha acaba. OFX 2.x (XML) fecha.
    const m = bloco.match(new RegExp("<" + nome + ">([^<\\r\\n]*)", "i"));
    return m ? desfazerEntidades(m[1].trim()) : "";
  }
  function desfazerEntidades(s) {
    return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  }

  // Devolve { conta: { banco, agencia, numero, tipo }, saldo: { valor, data } | null, transacoes: [{ data, valor, descricao, id }] }
  function lerOFX(texto) {
    const s = String(texto);
    if (!ehOFX(s)) throw new Error("Esse arquivo não é um OFX.");
    const cartao = /<CCSTMTRS>/i.test(s);
    const conta = {
      banco: tag(s, "BANKID") || tag(s, "ORG"),
      agencia: tag(s, "BRANCHID"),
      numero: tag(s, "ACCTID"),
      tipo: cartao ? "cartao" : (/^SAVINGS$/i.test(tag(s, "ACCTTYPE")) ? "poupanca" : "corrente"),
    };
    const transacoes = [];
    const re = /<STMTTRN>([\s\S]*?)(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi;
    let m;
    while ((m = re.exec(s))) {
      const b = m[1];
      const data = lerData(tag(b, "DTPOSTED"), "amd");
      const valor = D.lerValor(tag(b, "TRNAMT"));
      if (!data || valor === null) continue;
      const memo = tag(b, "MEMO");
      const nome = tag(b, "NAME");
      const descricao = (memo && nome && !memo.toLowerCase().includes(nome.toLowerCase()) ? nome + " " + memo : memo || nome || tag(b, "TRNTYPE")).replace(/\s+/g, " ").trim();
      transacoes.push({ data, valor, descricao: descricao || "Sem descrição", id: tag(b, "FITID") || "" });
    }
    let saldo = null;
    const ledger = s.match(/<LEDGERBAL>([\s\S]*?)(?:<\/LEDGERBAL>|<AVAILBAL>|<\/STMTRS>|<\/CCSTMTRS>)/i);
    if (ledger) {
      const valor = D.lerValor(tag(ledger[1], "BALAMT"));
      const data = lerData(tag(ledger[1], "DTASOF"), "amd");
      if (valor !== null) saldo = { valor, data };
    }
    return { conta, saldo, transacoes };
  }

  // ---------- CSV ----------
  function adivinharSeparador(texto) {
    const linhas = String(texto).split(/\r?\n/).filter((l) => l.trim()).slice(0, 10);
    let melhor = ";", pontos = -1;
    for (const sep of [";", ",", "\t", "|"]) {
      const contagens = linhas.map((l) => dividirLinha(l, sep).length);
      const minimo = Math.min(...contagens);
      const iguais = contagens.filter((c) => c === contagens[0]).length;
      const p = minimo > 1 ? iguais * 10 + minimo : 0;
      if (p > pontos) { pontos = p; melhor = sep; }
    }
    return melhor;
  }

  function dividirLinha(linha, sep) {
    return lerCSV(linha, sep)[0] || [];
  }

  // CSV com aspas ("a;b" vira uma célula, "" vira ").
  function lerCSV(texto, separador) {
    const s = String(texto).replace(/^\uFEFF/, "");
    const sep = separador || adivinharSeparador(s);
    const linhas = [];
    let linha = [], celula = "", aspas = false;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (aspas) {
        if (c === '"') {
          if (s[i + 1] === '"') { celula += '"'; i++; } else aspas = false;
        } else celula += c;
      } else if (c === '"' && celula.trim() === "") { aspas = true; celula = ""; }
      else if (c === sep) { linha.push(celula.trim()); celula = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && s[i + 1] === "\n") i++;
        linha.push(celula.trim());
        if (linha.some((x) => x !== "")) linhas.push(linha);
        linha = []; celula = "";
      } else celula += c;
    }
    linha.push(celula.trim());
    if (linha.some((x) => x !== "")) linhas.push(linha);
    return linhas;
  }

  function normalizar(t) {
    return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }

  // Acha a linha de cabeçalho (bancos às vezes põem o nome da conta nas primeiras linhas) e qual coluna é o quê.
  // Devolve { linhaCabecalho, data, descricao, valor, entrada, saida } com índices de coluna (-1 = não tem).
  function adivinharColunas(linhas) {
    const NOMES = {
      data: ["data", "data lancamento", "data do lancamento", "data movimento", "dt lancamento", "date", "data transacao", "data compra"],
      descricao: ["descricao", "historico", "lancamento", "estabelecimento", "detalhes", "description", "titulo", "memo", "descricao do lancamento", "identificador", "title", "nome"],
      valor: ["valor", "valor r", "valor rs", "amount", "valor brl", "quantia", "montante", "valor em r"],
      entrada: ["entrada", "entradas", "credito", "creditos", "credito r", "receita"],
      saida: ["saida", "saidas", "debito", "debitos", "debito r", "despesa"],
    };
    const achar = (cab, lista, usados) => {
      for (const nome of lista) {
        const i = cab.findIndex((c, k) => !usados.includes(k) && c === nome);
        if (i >= 0) return i;
      }
      for (const nome of lista) {
        const i = cab.findIndex((c, k) => !usados.includes(k) && c.startsWith(nome + " "));
        if (i >= 0) return i;
      }
      return -1;
    };
    const limite = Math.min(linhas.length, 15);
    for (let l = 0; l < limite; l++) {
      const cab = linhas[l].map(normalizar);
      const usados = [];
      const r = { linhaCabecalho: l };
      for (const campo of ["data", "valor", "entrada", "saida", "descricao"]) {
        r[campo] = achar(cab, NOMES[campo], usados);
        if (r[campo] >= 0) usados.push(r[campo]);
      }
      if (r.data >= 0 && (r.valor >= 0 || r.entrada >= 0 || r.saida >= 0)) return r;
    }
    // Sem cabeçalho reconhecido: tenta pelo conteúdo da primeira linha com data.
    for (let l = 0; l < limite; l++) {
      const linha = linhas[l];
      const data = linha.findIndex((c) => lerData(c));
      if (data < 0) continue;
      let valor = -1;
      for (let k = linha.length - 1; k >= 0; k--) if (k !== data && /\d/.test(linha[k]) && D.lerValor(linha[k]) !== null && !lerData(linha[k])) { valor = k; break; }
      const descricao = linha.findIndex((c, k) => k !== data && k !== valor && /[a-z]/i.test(c));
      if (valor >= 0) return { linhaCabecalho: l - 1, data, descricao, valor, entrada: -1, saida: -1 };
    }
    return { linhaCabecalho: 0, data: -1, descricao: -1, valor: -1, entrada: -1, saida: -1 };
  }

  // mapa: { linhaCabecalho, data, descricao, valor, entrada, saida, formatoData, inverter }
  // Devolve { transacoes, ignoradas } (linhas sem data ou valor, como "Saldo anterior" sem valor, contam como ignoradas).
  function transacoesDoCSV(linhas, mapa) {
    const transacoes = [];
    let ignoradas = 0;
    const formato = mapa.formatoData || adivinharFormatoData(linhas.slice(mapa.linhaCabecalho + 1).map((l) => l[mapa.data]));
    for (let i = mapa.linhaCabecalho + 1; i < linhas.length; i++) {
      const l = linhas[i];
      const data = lerData(l[mapa.data], formato);
      let valor = null;
      if (mapa.valor >= 0) valor = D.lerValor(l[mapa.valor]);
      else {
        const e = mapa.entrada >= 0 ? D.lerValor(l[mapa.entrada]) : null;
        const sd = mapa.saida >= 0 ? D.lerValor(l[mapa.saida]) : null;
        if (e !== null || sd !== null) valor = Math.abs(e || 0) - Math.abs(sd || 0);
      }
      const descricao = (mapa.descricao >= 0 ? l[mapa.descricao] : "") || "";
      if (!data || valor === null || valor === 0 || /^saldo\b/i.test(normalizar(descricao))) { ignoradas++; continue; }
      transacoes.push({ data, valor: mapa.inverter ? -valor : valor, descricao: descricao.replace(/\s+/g, " ").trim() || "Sem descrição", id: "" });
    }
    return { transacoes, ignoradas, formatoData: formato };
  }

  const api = { decodificar, lerData, adivinharFormatoData, ehOFX, lerOFX, lerCSV, adivinharSeparador, adivinharColunas, transacoesDoCSV, normalizar };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.Extratos = api;
})(typeof window !== "undefined" ? window : globalThis);
