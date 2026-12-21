// Regras da Carteira, sem tela: contas, lançamentos, categorias automáticas, importação sem repetir,
// saldos, resumo do mês, orçamentos, busca, planilha CSV e conferência de arquivos de backup.
// Valores sempre em centavos (inteiros). Datas sempre "AAAA-MM-DD". Usado pelo app (window.Carteira) e pelos testes.
(function (raiz) {
  "use strict";

  const VERSAO = 1;
  const TRANSFERENCIA = "transferencia"; // categoria especial: não entra em entradas nem gastos

  const TIPOS_CONTA = {
    corrente: "Conta corrente",
    poupanca: "Poupança",
    cartao: "Cartão de crédito",
    dinheiro: "Dinheiro",
    investimento: "Investimento",
  };

  // Categorias iniciais (a pessoa pode renomear, apagar e criar outras). icone = nome do desenho em app.js.
  const CATEGORIAS_PADRAO = [
    { id: "alimentacao", nome: "Alimentação", icone: "talheres", tipo: "despesa" },
    { id: "mercado", nome: "Mercado", icone: "carrinho", tipo: "despesa" },
    { id: "transporte", nome: "Transporte", icone: "carro", tipo: "despesa" },
    { id: "moradia", nome: "Moradia", icone: "casa", tipo: "despesa" },
    { id: "contas", nome: "Contas da casa", icone: "raio", tipo: "despesa" },
    { id: "saude", nome: "Saúde", icone: "coracao", tipo: "despesa" },
    { id: "educacao", nome: "Educação", icone: "livro", tipo: "despesa" },
    { id: "lazer", nome: "Lazer", icone: "estrela", tipo: "despesa" },
    { id: "compras", nome: "Compras", icone: "sacola", tipo: "despesa" },
    { id: "assinaturas", nome: "Assinaturas", icone: "repetir", tipo: "despesa" },
    { id: "taxas", nome: "Impostos e taxas", icone: "recibo", tipo: "despesa" },
    { id: "outros", nome: "Outros gastos", icone: "pontos", tipo: "despesa" },
    { id: "salario", nome: "Salário", icone: "carteira", tipo: "receita" },
    { id: "rendimentos", nome: "Rendimentos", icone: "grafico", tipo: "receita" },
    { id: "outras-entradas", nome: "Outras entradas", icone: "entrada", tipo: "receita" },
    { id: TRANSFERENCIA, nome: "Entre minhas contas", icone: "trocar", tipo: "transferencia" },
  ];

  // Palavras que já vêm configuradas. Valem como palavra inteira, sem acento e sem diferença de maiúsculas.
  const REGRAS_PADRAO = [
    ["ifood", "alimentacao"], ["rappi", "alimentacao"], ["restaurante", "alimentacao"], ["lanchonete", "alimentacao"],
    ["padaria", "alimentacao"], ["pizzaria", "alimentacao"], ["burger", "alimentacao"], ["mc donalds", "alimentacao"], ["mcdonalds", "alimentacao"],
    ["supermercado", "mercado"], ["mercado", "mercado"], ["atacadao", "mercado"], ["assai", "mercado"], ["carrefour", "mercado"],
    ["mateus", "mercado"], ["hortifruti", "mercado"], ["acougue", "mercado"],
    ["uber", "transporte"], ["99app", "transporte"], ["99 pop", "transporte"], ["posto", "transporte"], ["combustivel", "transporte"],
    ["shell", "transporte"], ["ipiranga", "transporte"], ["estacionamento", "transporte"], ["pedagio", "transporte"],
    ["aluguel", "moradia"], ["condominio", "moradia"],
    ["equatorial", "contas"], ["energia", "contas"], ["caema", "contas"], ["agua", "contas"], ["internet", "contas"],
    ["claro", "contas"], ["vivo", "contas"], ["tim", "contas"], ["gas", "contas"],
    ["farmacia", "saude"], ["drogaria", "saude"], ["pague menos", "saude"], ["extrafarma", "saude"], ["drogasil", "saude"],
    ["hospital", "saude"], ["clinica", "saude"], ["laboratorio", "saude"], ["unimed", "saude"],
    ["escola", "educacao"], ["faculdade", "educacao"], ["curso", "educacao"], ["udemy", "educacao"], ["livraria", "educacao"],
    ["netflix", "assinaturas"], ["spotify", "assinaturas"], ["disney", "assinaturas"], ["prime video", "assinaturas"],
    ["youtube", "assinaturas"], ["google one", "assinaturas"], ["icloud", "assinaturas"], ["deezer", "assinaturas"], ["globoplay", "assinaturas"],
    ["cinema", "lazer"], ["ingresso", "lazer"], ["steam", "lazer"], ["playstation", "lazer"],
    ["amazon", "compras"], ["mercado livre", "compras"], ["mercadolivre", "compras"], ["shopee", "compras"], ["magalu", "compras"],
    ["americanas", "compras"], ["shein", "compras"], ["aliexpress", "compras"],
    ["iof", "taxas"], ["tarifa", "taxas"], ["anuidade", "taxas"], ["juros", "taxas"], ["iptu", "taxas"], ["ipva", "taxas"], ["multa", "taxas"],
    ["salario", "salario"], ["folha de pagamento", "salario"], ["proventos", "salario"],
    ["rendimento", "rendimentos"], ["rendimentos", "rendimentos"], ["dividendos", "rendimentos"],
    ["pagamento de fatura", TRANSFERENCIA], ["pagamento fatura", TRANSFERENCIA], ["pag fatura", TRANSFERENCIA],
    ["fatura cartao", TRANSFERENCIA], ["aplicacao", TRANSFERENCIA], ["resgate", TRANSFERENCIA],
  ];

  function normalizar(t) {
    return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }

  function novoId() {
    const c = raiz.crypto || globalThis.crypto;
    const b = c.getRandomValues(new Uint8Array(8));
    return Date.now().toString(36) + Array.from(b, (x) => x.toString(36)).join("").slice(0, 10);
  }

  function estadoInicial() {
    return {
      versao: VERSAO,
      contas: [],
      lancamentos: [],
      categorias: CATEGORIAS_PADRAO.map((c) => ({ ...c })),
      regras: REGRAS_PADRAO.map(([palavra, categoria], i) => ({ id: "r" + i, palavra, categoria })),
      orcamentos: {},
    };
  }

  // ---------- Categorias automáticas ----------
  function tipoDaCategoria(estado, id) {
    const c = estado.categorias.find((x) => x.id === id);
    return c ? c.tipo : null;
  }

  function contemPalavra(texto, palavra) {
    const p = normalizar(palavra);
    if (!p) return false;
    return (" " + texto + " ").includes(" " + p + " ");
  }

  // Escolhe a categoria de um lançamento: a regra com a palavra mais longa que aparece na descrição ganha.
  // Uma regra de despesa não vale para entrada de dinheiro, e vice-versa.
  function categorizar(estado, descricao, valor) {
    const texto = normalizar(descricao);
    const regras = estado.regras.slice().sort((a, b) => normalizar(b.palavra).length - normalizar(a.palavra).length);
    for (const r of regras) {
      const tipo = tipoDaCategoria(estado, r.categoria);
      if (!tipo) continue;
      if (tipo === "despesa" && valor > 0) continue;
      if (tipo === "receita" && valor < 0) continue;
      if (contemPalavra(texto, r.palavra)) return r.categoria;
    }
    return padraoPara(estado, valor);
  }

  function padraoPara(estado, valor) {
    const id = valor >= 0 ? "outras-entradas" : "outros";
    if (estado.categorias.some((c) => c.id === id)) return id;
    const c = estado.categorias.find((x) => x.tipo === (valor >= 0 ? "receita" : "despesa"));
    return c ? c.id : null;
  }

  // Sugestão de palavra para lembrar a categoria: a primeira palavra que não é genérica do banco.
  const GENERICAS = new Set(["compra", "compras", "pix", "pagamento", "pagto", "pag", "debito", "credito", "cartao", "enviado", "recebido",
    "transferencia", "transf", "ted", "doc", "boleto", "no", "na", "de", "do", "da", "em", "para", "com", "elo", "visa", "master",
    "mastercard", "internacional", "nacional", "parcela", "parc", "ltda", "me", "sa", "eireli", "qr", "code"]);
  function sugerirPalavra(descricao) {
    const palavras = normalizar(descricao).split(" ").filter((p) => p.length >= 3 && !GENERICAS.has(p) && !/^\d+$/.test(p));
    return palavras[0] || "";
  }

  // Reaplica as regras nos lançamentos que a pessoa não escolheu à mão. Devolve quantos mudaram.
  function reaplicarRegras(estado) {
    let mudou = 0;
    for (const l of estado.lancamentos) {
      if (l.manual || l.transferencia) continue;
      const nova = categorizar(estado, l.descricao, l.valor);
      if (nova && nova !== l.categoria) { l.categoria = nova; mudou++; }
    }
    return mudou;
  }

  // ---------- Importação sem repetir ----------
  // Um lançamento do OFX tem um código (FITID) único no banco. Sem código, a chave é data + valor + descrição;
  // e se o mesmo extrato tem duas compras iguais no mesmo dia, as duas entram (conta quantas já existem).
  function chaveBase(contaId, t) {
    return [contaId, t.data, t.valor, normalizar(t.descricao)].join("|");
  }

  function importar(estado, contaId, transacoes, origem) {
    const conta = estado.contas.find((c) => c.id === contaId);
    if (!conta) throw new Error("Conta não encontrada.");
    const ids = new Set();
    const contagem = new Map();
    for (const l of estado.lancamentos) {
      if (l.conta !== contaId) continue;
      if (l.idBanco) ids.add(l.idBanco);
      const k = chaveBase(contaId, l);
      contagem.set(k, (contagem.get(k) || 0) + 1);
    }
    const vistosNoArquivo = new Map();
    const novos = [];
    let repetidos = 0;
    for (const t of transacoes) {
      if (t.id) {
        if (ids.has(t.id)) { repetidos++; continue; }
        ids.add(t.id);
      }
      const k = chaveBase(contaId, t);
      const n = (vistosNoArquivo.get(k) || 0) + 1;
      vistosNoArquivo.set(k, n);
      if (!t.id && n <= (contagem.get(k) || 0)) { repetidos++; continue; }
      if (t.id && (contagem.get(k) || 0) >= n && estado.lancamentos.some((l) => l.conta === contaId && !l.idBanco && chaveBase(contaId, l) === k)) {
        // Já foi lançado à mão ou veio de um CSV sem código: não duplica.
        repetidos++; continue;
      }
      const l = {
        id: novoId(),
        conta: contaId,
        data: t.data,
        valor: t.valor,
        descricao: String(t.descricao || "").slice(0, 200),
        categoria: categorizar(estado, t.descricao, t.valor),
        nota: "",
        origem: origem || "arquivo",
      };
      if (t.id) l.idBanco = String(t.id).slice(0, 120);
      novos.push(l);
    }
    estado.lancamentos.push(...novos);
    return { novos: novos.length, repetidos, adicionados: novos };
  }

  // ---------- Lançamentos manuais e transferências ----------
  function novoLancamento(estado, dados) {
    const l = {
      id: novoId(),
      conta: dados.conta,
      data: dados.data,
      valor: dados.valor,
      descricao: String(dados.descricao || "").trim().slice(0, 200) || (dados.valor >= 0 ? "Entrada" : "Gasto"),
      categoria: dados.categoria || categorizar(estado, dados.descricao, dados.valor),
      nota: String(dados.nota || "").slice(0, 500),
      origem: "manual",
      manual: !!dados.categoria,
    };
    estado.lancamentos.push(l);
    return l;
  }

  // Transferência entre contas da própria pessoa: sai de uma, entra na outra. Não conta como gasto nem entrada.
  function transferir(estado, de, para, valor, data, descricao) {
    if (de === para) throw new Error("Escolha duas contas diferentes.");
    const v = Math.abs(valor);
    const par = novoId();
    const nomeDe = (estado.contas.find((c) => c.id === de) || {}).nome || "";
    const nomePara = (estado.contas.find((c) => c.id === para) || {}).nome || "";
    const texto = String(descricao || "").trim();
    const saida = { id: novoId(), conta: de, data, valor: -v, descricao: texto || "Para " + nomePara, categoria: TRANSFERENCIA, nota: "", origem: "manual", manual: true, transferencia: par };
    const entrada = { id: novoId(), conta: para, data, valor: v, descricao: texto || "De " + nomeDe, categoria: TRANSFERENCIA, nota: "", origem: "manual", manual: true, transferencia: par };
    estado.lancamentos.push(saida, entrada);
    return [saida, entrada];
  }

  // ---------- Saldos e resumos ----------
  function saldoConta(estado, contaId, ate) {
    const conta = estado.contas.find((c) => c.id === contaId);
    if (!conta) return 0;
    let s = conta.saldoInicial || 0;
    for (const l of estado.lancamentos) if (l.conta === contaId && (!ate || l.data <= ate)) s += l.valor;
    return s;
  }

  function saldoTotal(estado) {
    return estado.contas.filter((c) => !c.arquivada).reduce((t, c) => t + saldoConta(estado, c.id), 0);
  }

  function mesDe(data) {
    return String(data).slice(0, 7);
  }

  // Resumo de um mês ("AAAA-MM"): entradas, gastos, resultado e gastos por categoria (maior primeiro).
  function resumoMes(estado, mes, contaId) {
    let entradas = 0, gastos = 0;
    const porCategoria = new Map();
    for (const l of estado.lancamentos) {
      if (mesDe(l.data) !== mes || (contaId && l.conta !== contaId)) continue;
      if (l.categoria === TRANSFERENCIA) continue;
      if (l.valor >= 0) entradas += l.valor;
      else {
        gastos += -l.valor;
        porCategoria.set(l.categoria, (porCategoria.get(l.categoria) || 0) + -l.valor);
      }
    }
    // Um estorno (valor positivo numa categoria de despesa) abate o gasto daquela categoria, em vez de contar como entrada.
    for (const l of estado.lancamentos) {
      if (mesDe(l.data) !== mes || (contaId && l.conta !== contaId) || l.valor <= 0) continue;
      if (tipoDaCategoria(estado, l.categoria) === "despesa") {
        entradas -= l.valor;
        gastos -= l.valor;
        porCategoria.set(l.categoria, (porCategoria.get(l.categoria) || 0) - l.valor);
      }
    }
    const lista = [...porCategoria.entries()].filter(([, v]) => v > 0).map(([categoria, valor]) => ({ categoria, valor })).sort((a, b) => b.valor - a.valor);
    return { mes, entradas, gastos, resultado: entradas - gastos, porCategoria: lista };
  }

  // Orçamento do mês: para cada categoria com limite, quanto já foi e quanto falta.
  function orcamentosDoMes(estado, mes) {
    const gastos = new Map(resumoMes(estado, mes).porCategoria.map((x) => [x.categoria, x.valor]));
    return Object.entries(estado.orcamentos || {})
      .filter(([id, limite]) => limite > 0 && estado.categorias.some((c) => c.id === id))
      .map(([categoria, limite]) => {
        const gasto = gastos.get(categoria) || 0;
        return { categoria, limite, gasto, falta: limite - gasto, fracao: gasto / limite };
      })
      .sort((a, b) => b.fracao - a.fracao);
  }

  function mesesComLancamentos(estado) {
    return [...new Set(estado.lancamentos.map((l) => mesDe(l.data)))].sort();
  }

  // ---------- Busca ----------
  function filtrar(estado, filtro) {
    const f = filtro || {};
    const termos = normalizar(f.texto).split(" ").filter(Boolean);
    const nomes = new Map(estado.categorias.map((c) => [c.id, normalizar(c.nome)]));
    return estado.lancamentos
      .filter((l) => {
        if (f.conta && l.conta !== f.conta) return false;
        if (f.categoria && l.categoria !== f.categoria) return false;
        if (f.mes && !termos.length && mesDe(l.data) !== f.mes) return false;
        if (f.tipo === "entradas" && l.valor < 0) return false;
        if (f.tipo === "gastos" && l.valor >= 0) return false;
        if (termos.length) {
          const texto = normalizar(l.descricao + " " + (l.nota || "")) + " " + (nomes.get(l.categoria) || "") + " " + Math.abs(l.valor / 100).toFixed(2).replace(".", " ");
          if (!termos.every((t) => texto.includes(t))) return false;
        }
        return true;
      })
      .sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
  }

  // ---------- Planilha CSV (abre no Excel e no Google Planilhas em português) ----------
  function celula(v) {
    let s = String(v == null ? "" : v);
    if (/^[=+\-@\t\r]/.test(s) && !/^[-+]?\d/.test(s)) s = "'" + s; // evita fórmula escondida na planilha
    return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportarCSV(estado, lancamentos) {
    const contas = new Map(estado.contas.map((c) => [c.id, c.nome]));
    const cats = new Map(estado.categorias.map((c) => [c.id, c.nome]));
    const linhas = [["Data", "Conta", "Descrição", "Categoria", "Valor", "Observação"]];
    for (const l of (lancamentos || estado.lancamentos).slice().sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0))) {
      const [a, m, d] = l.data.split("-");
      const valor = (l.valor < 0 ? "-" : "") + (Math.floor(Math.abs(l.valor) / 100)) + "," + String(Math.abs(l.valor) % 100).padStart(2, "0");
      linhas.push([d + "/" + m + "/" + a, contas.get(l.conta) || "", l.descricao, cats.get(l.categoria) || "", valor, l.nota || ""]);
    }
    return "\uFEFF" + linhas.map((l) => l.map(celula).join(";")).join("\r\n") + "\r\n";
  }

  // ---------- Conferência de dados vindos de arquivo (backup) ----------
  const texto = (v, max) => String(v == null ? "" : v).slice(0, max);
  const idOk = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(v);
  const dataOk = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const centavosOk = (v) => Number.isSafeInteger(v) && Math.abs(v) < 1e13;

  // Recebe qualquer coisa e devolve um estado válido (o que não serve é descartado). Lança erro se não for da Carteira.
  function limparEstado(obj) {
    if (!obj || typeof obj !== "object" || !Array.isArray(obj.contas) || !Array.isArray(obj.lancamentos)) throw new Error("formato");
    const e = estadoInicial();
    if (Array.isArray(obj.categorias) && obj.categorias.length) {
      e.categorias = obj.categorias
        .filter((c) => c && idOk(c.id) && ["despesa", "receita", "transferencia"].includes(c.tipo))
        .map((c) => ({ id: c.id, nome: texto(c.nome, 40) || "Categoria", icone: idOk(c.icone) ? c.icone : "pontos", tipo: c.tipo }));
      if (!e.categorias.some((c) => c.id === TRANSFERENCIA)) e.categorias.push({ ...CATEGORIAS_PADRAO.find((c) => c.id === TRANSFERENCIA) });
    }
    const cats = new Set(e.categorias.map((c) => c.id));
    if (Array.isArray(obj.regras)) {
      e.regras = obj.regras.filter((r) => r && idOk(r.id) && cats.has(r.categoria) && normalizar(r.palavra))
        .map((r) => ({ id: r.id, palavra: texto(r.palavra, 60), categoria: r.categoria }));
    }
    e.contas = obj.contas.filter((c) => c && idOk(c.id)).map((c) => ({
      id: c.id,
      nome: texto(c.nome, 40) || "Conta",
      banco: texto(c.banco, 40),
      tipo: TIPOS_CONTA[c.tipo] ? c.tipo : "corrente",
      saldoInicial: centavosOk(c.saldoInicial) ? c.saldoInicial : 0,
      arquivada: !!c.arquivada,
      numero: texto(c.numero, 40),
    }));
    const contas = new Set(e.contas.map((c) => c.id));
    e.lancamentos = obj.lancamentos.filter((l) => l && idOk(l.id) && contas.has(l.conta) && dataOk(l.data) && centavosOk(l.valor)).map((l) => {
      const n = {
        id: l.id, conta: l.conta, data: l.data, valor: l.valor,
        descricao: texto(l.descricao, 200), categoria: cats.has(l.categoria) ? l.categoria : null,
        nota: texto(l.nota, 500), origem: ["manual", "ofx", "csv", "arquivo"].includes(l.origem) ? l.origem : "arquivo",
      };
      if (!n.categoria) n.categoria = padraoPara(e, n.valor);
      if (l.manual) n.manual = true;
      if (l.idBanco) n.idBanco = texto(l.idBanco, 120);
      if (idOk(l.transferencia)) n.transferencia = l.transferencia;
      return n;
    });
    if (obj.orcamentos && typeof obj.orcamentos === "object") {
      for (const [id, v] of Object.entries(obj.orcamentos)) if (cats.has(id) && centavosOk(v) && v > 0) e.orcamentos[id] = v;
    }
    return e;
  }

  const api = {
    VERSAO, TRANSFERENCIA, TIPOS_CONTA, CATEGORIAS_PADRAO, REGRAS_PADRAO,
    normalizar, novoId, estadoInicial, categorizar, sugerirPalavra, reaplicarRegras, importar, novoLancamento, transferir,
    saldoConta, saldoTotal, mesDe, resumoMes, orcamentosDoMes, mesesComLancamentos, filtrar, exportarCSV, limparEstado, tipoDaCategoria,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.Carteira = api;
})(typeof window !== "undefined" ? window : globalThis);
