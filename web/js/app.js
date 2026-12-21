// Carteira ZinidTech: telas, formulários e arquivos. As regras ficam em carteira.js, extratos.js, dinheiro.js e cofre.js.
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const D = window.Dinheiro;
  const C = window.Carteira;
  const E = window.Extratos;
  const esc = ZT.escapar;
  const CHAVE = "zt-carteira";

  // ---------- Ícones (traço 2 px, estilo do padrão ZinidTech) ----------
  const DESENHOS = {
    talheres: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 0-4 2-4 6v4h4"/>',
    carrinho: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h11l2-8H6.2"/>',
    carro: '<path d="M5 17h14M5 17v2M19 17v2M3 13l2-6h14l2 6v4H3z"/><circle cx="7.5" cy="13.5" r="1"/><circle cx="16.5" cy="13.5" r="1"/>',
    casa: '<path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6"/>',
    raio: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    coracao: '<path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z"/>',
    livro: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
    estrela: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    sacola: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
    repetir: '<path d="M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4"/>',
    recibo: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4"/>',
    pontos: '<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>',
    carteira: '<path d="M4 7h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 7l11-4v4"/><circle cx="16" cy="13.5" r="1"/>',
    grafico: '<path d="M3 20h18M6 16l4-5 4 3 5-7"/>',
    entrada: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
    trocar: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    arquivo: '<path d="M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6"/>',
    banco: '<path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    cartao: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>',
    dinheiro: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v.01M18 15v.01"/>',
    investimento: '<path d="M3 20h18M7 20v-6M12 20V9M17 20V4"/>',
    poupanca: '<path d="M5 11a7 6 0 0 1 13-2h2v4l-2 1v3h-3v2h-3v-2H9v2H6v-3a6 6 0 0 1-1-5z"/><circle cx="15" cy="11" r="0.6"/>',
    editar: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
    importar: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  };
  const ICONES_CONTA = { corrente: "banco", poupanca: "poupanca", cartao: "cartao", dinheiro: "dinheiro", investimento: "investimento" };
  const ICONES_LIVRES = ["talheres", "carrinho", "carro", "casa", "raio", "coracao", "livro", "estrela", "sacola", "repetir", "recibo", "pontos", "carteira", "grafico", "entrada", "dinheiro", "cartao"];

  function icone(nome) {
    if (DESENHOS[nome]) return `<svg viewBox="0 0 24 24" aria-hidden="true">${DESENHOS[nome]}</svg>`;
    return ZT.icone(nome);
  }

  // ---------- Estado ----------
  let estado;
  try {
    const salvo = ZT.carregar(CHAVE, null);
    estado = salvo ? C.limparEstado(salvo) : C.estadoInicial();
  } catch (e) {
    estado = C.estadoInicial();
  }
  function salvar() {
    ZT.salvar(CHAVE, estado);
  }

  // ---------- Datas ----------
  const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  function hoje() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function somarMes(mes, n) {
    const [a, m] = mes.split("-").map(Number);
    const d = new Date(a, m - 1 + n, 1);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  }
  function nomeMes(mes, curto) {
    const [a, m] = mes.split("-").map(Number);
    const nome = curto ? ZT.MESES[m - 1] : MESES_LONGOS[m - 1];
    const ano = String(new Date().getFullYear());
    return curto ? nome : nome.charAt(0).toUpperCase() + nome.slice(1) + (String(a) === ano ? "" : " de " + a);
  }
  function nomeDia(data) {
    const [a, m, d] = data.split("-").map(Number);
    const dt = new Date(a, m - 1, d);
    const h = hoje();
    if (data === h) return "Hoje";
    const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
    if (a === ontem.getFullYear() && m === ontem.getMonth() + 1 && d === ontem.getDate()) return "Ontem";
    return DIAS[dt.getDay()] + ", " + d + " de " + MESES_LONGOS[m - 1] + (a === new Date().getFullYear() ? "" : " de " + a);
  }
  function dataCurta(data) {
    const [, m, d] = data.split("-");
    return d + "/" + m;
  }

  let mes = hoje().slice(0, 7);
  let tela = "resumo";
  let destacar = new Set();

  // ---------- Ajudantes ----------
  const categoria = (id) => estado.categorias.find((c) => c.id === id) || { id, nome: "Sem categoria", icone: "pontos", tipo: "despesa" };
  const conta = (id) => estado.contas.find((c) => c.id === id);
  const contasAtivas = () => estado.contas.filter((c) => !c.arquivada);
  function classeValor(l) {
    if (l.categoria === C.TRANSFERENCIA) return "valor transferencia";
    return l.valor >= 0 ? "valor entrada" : "valor";
  }
  function opcoesContas(select, valor, comTodas, comNova) {
    let html = comTodas ? '<option value="">Contas: todas</option>' : "";
    html += contasAtivas().map((c) => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join("");
    if (comNova) html += '<option value="__nova">+ Nova conta…</option>';
    select.innerHTML = html;
    if (valor !== undefined && [...select.options].some((o) => o.value === valor)) select.value = valor;
  }
  function opcoesCategorias(select, valor, filtroTipo, comTodas) {
    const grupos = { despesa: "Gastos", receita: "Entradas", transferencia: "Outros" };
    let html = comTodas ? '<option value="">Categorias: todas</option>' : "";
    for (const tipo of ["despesa", "receita", "transferencia"]) {
      if (filtroTipo && !filtroTipo.includes(tipo)) continue;
      const lista = estado.categorias.filter((c) => c.tipo === tipo);
      if (!lista.length) continue;
      html += `<optgroup label="${grupos[tipo]}">` + lista.map((c) => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join("") + "</optgroup>";
    }
    select.innerHTML = html;
    if (valor && [...select.options].some((o) => o.value === valor)) select.value = valor;
  }

  // ---------- Telas ----------
  function render() {
    const temContas = estado.contas.length > 0;
    $("boas-vindas").hidden = temContas;
    $("mes-barra").hidden = !temContas || tela === "contas";
    $("novo-lancamento").hidden = !temContas;
    document.querySelector(".abas").hidden = !temContas;
    for (const t of ["resumo", "extrato", "contas"]) {
      $("tela-" + t).hidden = !temContas || t !== tela;
      $("aba-" + t).setAttribute("aria-selected", String(t === tela));
    }
    $("mes-nome").textContent = nomeMes(mes);
    $("mes-seguinte").disabled = mes >= hoje().slice(0, 7) && !estado.lancamentos.some((l) => C.mesDe(l.data) > mes);
    if (!temContas) return;
    if (tela === "resumo") renderResumo();
    else if (tela === "extrato") renderExtrato();
    else renderContas();
  }

  function renderResumo() {
    const total = C.saldoTotal(estado);
    $("saldo-total").textContent = D.formatar(total);
    $("saldo-total").className = "valor-grande " + (total < 0 ? "negativo" : "");
    $("mini-contas").innerHTML = contasAtivas().map((c) => {
      const s = C.saldoConta(estado, c.id);
      return `<button class="mini-conta" type="button" data-conta="${esc(c.id)}"><small>${esc(c.nome)}</small><span class="${s < 0 ? "" : ""}">${D.formatar(s)}</span></button>`;
    }).join("");

    const r = C.resumoMes(estado, mes);
    $("mes-entradas").textContent = D.formatar(r.entradas);
    $("mes-gastos").textContent = D.formatar(r.gastos);
    $("mes-resultado").textContent = D.formatar(r.resultado);
    $("mes-resultado").className = r.resultado >= 0 ? "positivo" : "";

    const maior = r.porCategoria.length ? r.porCategoria[0].valor : 1;
    $("barras-categorias").innerHTML = r.porCategoria.map((x) => {
      const c = categoria(x.categoria);
      const pct = r.gastos ? Math.round((x.valor / r.gastos) * 100) : 0;
      return `<li class="barra-item clicavel" data-categoria="${esc(c.id)}" role="button" tabindex="0" aria-label="${esc(c.nome)}: ${D.formatar(x.valor)}, ${pct}% dos gastos">
        <span class="icone-cat">${icone(c.icone)}</span>
        <span class="barra-nome">${esc(c.nome)}</span>
        <span class="barra-valor">${D.formatar(x.valor)} <small class="zt-apoio">${pct}%</small></span>
        <span class="barra-trilho"><span class="barra-cheia categoria" data-largura="${Math.max(1, (x.valor / maior) * 100)}"></span></span>
      </li>`;
    }).join("");
    $("sem-gastos").hidden = r.porCategoria.length > 0;

    const orc = C.orcamentosDoMes(estado, mes);
    $("barras-orcamento").innerHTML = orc.map((o) => {
      const c = categoria(o.categoria);
      const classe = o.fracao > 1 ? "passou" : o.fracao >= 0.8 ? "alerta" : "ok";
      const sub = o.falta >= 0 ? "Ainda pode gastar " + D.formatar(o.falta) : "Passou " + D.formatar(-o.falta) + " do limite";
      return `<li class="barra-item">
        <span class="icone-cat">${icone(c.icone)}</span>
        <span class="barra-nome">${esc(c.nome)}</span>
        <span class="barra-valor">${D.formatar(o.gasto)} <small class="zt-apoio">de ${D.formatar(o.limite)}</small></span>
        <span class="barra-trilho"><span class="barra-cheia ${classe}" data-largura="${Math.min(100, Math.max(1, o.fracao * 100))}"></span></span>
        <span class="barra-sub ${o.falta < 0 ? "passou" : ""}">${sub}</span>
      </li>`;
    }).join("");
    $("sem-orcamento").hidden = orc.length > 0;

    const meses = [5, 4, 3, 2, 1, 0].map((n) => somarMes(mes, -n));
    const resumos = meses.map((m) => C.resumoMes(estado, m));
    const topo = Math.max(1, ...resumos.map((x) => Math.max(x.entradas, x.gastos)));
    $("colunas-meses").innerHTML = resumos.map((x) => `<div class="coluna ${x.mes === mes ? "atual" : ""}" title="${nomeMes(x.mes)}: entrou ${D.formatar(x.entradas)}, saiu ${D.formatar(x.gastos)}">
        <div class="coluna-pares"><span class="entrada" data-altura="${(x.entradas / topo) * 100}"></span><span class="saida" data-altura="${(x.gastos / topo) * 100}"></span></div>
        <small>${nomeMes(x.mes, true)}</small></div>`).join("");
    aplicarMedidas($("tela-resumo"));
    $("colunas-meses").setAttribute("aria-label", "Últimos 6 meses. " + resumos.map((x) => nomeMes(x.mes) + ": entrou " + D.formatar(x.entradas) + ", saiu " + D.formatar(x.gastos)).join(". "));
  }

  // A política de segurança (CSP) não deixa usar style="" no HTML; as medidas das barras entram pelo JavaScript.
  function aplicarMedidas(raiz) {
    raiz.querySelectorAll("[data-largura]").forEach((el) => el.style.setProperty("width", Number(el.dataset.largura).toFixed(2) + "%"));
    raiz.querySelectorAll("[data-altura]").forEach((el) => el.style.setProperty("height", Number(el.dataset.altura).toFixed(2) + "%"));
  }

  function renderExtrato() {
    const filtro = { mes, texto: $("busca").value, conta: $("filtro-conta").value, categoria: $("filtro-categoria").value };
    const lista = C.filtrar(estado, filtro);
    const buscando = !!filtro.texto.trim();
    const total = lista.reduce((t, l) => t + (l.categoria === C.TRANSFERENCIA ? 0 : l.valor), 0);
    $("total-filtro").textContent = lista.length
      ? (lista.length === 1 ? "1 lançamento" : lista.length + " lançamentos") + (buscando ? " em todos os meses" : "") + " · saldo " + D.formatar(total, { sinal: true })
      : "";
    const porDia = new Map();
    for (const l of lista.slice(0, 600)) {
      if (!porDia.has(l.data)) porDia.set(l.data, []);
      porDia.get(l.data).push(l);
    }
    let html = "";
    for (const [data, itens] of porDia) {
      const somaDia = itens.reduce((t, l) => t + (l.categoria === C.TRANSFERENCIA ? 0 : l.valor), 0);
      html += `<div class="dia"><p class="zt-rotulo">${esc(nomeDia(data))}</p><small>${D.formatar(somaDia, { sinal: true })}</small></div><ul class="lancamentos">`;
      for (const l of itens) {
        const c = categoria(l.categoria);
        const ct = conta(l.conta);
        html += `<li><button class="lancamento ${destacar.has(l.id) ? "novo" : ""}" type="button" data-lancamento="${esc(l.id)}">
          <span class="icone-cat">${icone(c.icone)}</span>
          <span class="lancamento-textos"><strong>${esc(l.descricao)}</strong><small>${esc(c.nome)} · ${esc(ct ? ct.nome : "")}${l.nota ? " · " + esc(l.nota) : ""}</small></span>
          <span class="${classeValor(l)}">${D.formatar(l.valor, { sinal: true })}</span>
        </button></li>`;
      }
      html += "</ul>";
    }
    if (lista.length > 600) html += `<p class="zt-apoio vazio-bloco">Mostrando os 600 mais recentes. Use a busca ou os filtros para achar os outros.</p>`;
    $("lista-extrato").innerHTML = html;
    $("sem-lancamentos").hidden = lista.length > 0;
    $("sem-lancamentos").textContent = buscando ? "Nada encontrado com essa busca." : "Nenhum lançamento em " + nomeMes(mes).toLowerCase() + ".";
  }

  function renderContas() {
    $("lista-contas").innerHTML = estado.contas.map((c) => {
      const s = C.saldoConta(estado, c.id);
      const qtd = estado.lancamentos.filter((l) => l.conta === c.id).length;
      return `<li><button class="conta-item" type="button" data-editar-conta="${esc(c.id)}">
        <span class="icone-cat">${icone(ICONES_CONTA[c.tipo] || "banco")}</span>
        <span class="lancamento-textos"><strong>${esc(c.nome)}</strong><small>${esc(C.TIPOS_CONTA[c.tipo])}${c.banco ? " · " + esc(c.banco) : ""} · ${qtd === 1 ? "1 lançamento" : qtd + " lançamentos"}</small></span>
        <span class="valor">${D.formatar(s)}</span>
      </button></li>`;
    }).join("");
  }

  // ---------- Abas, mês e filtros ----------
  function irPara(t) {
    tela = t;
    $("conteudo").scrollTop = 0;
    render();
  }
  document.querySelectorAll(".aba").forEach((b) => b.addEventListener("click", () => irPara(b.dataset.tela)));
  $("mes-anterior").innerHTML = icone("voltar");
  $("mes-seguinte").innerHTML = icone("avancar");
  $("mes-anterior").addEventListener("click", () => { mes = somarMes(mes, -1); render(); });
  $("mes-seguinte").addEventListener("click", () => { mes = somarMes(mes, 1); render(); });
  $("icone-busca").innerHTML = icone("busca");
  $("icone-busca-regras").innerHTML = icone("busca");
  let esperaBusca;
  $("busca").addEventListener("input", () => { clearTimeout(esperaBusca); esperaBusca = setTimeout(renderExtrato, 150); });
  $("filtro-conta").addEventListener("change", renderExtrato);
  $("filtro-categoria").addEventListener("change", renderExtrato);
  function atualizarFiltros() {
    opcoesContas($("filtro-conta"), $("filtro-conta").value, true);
    opcoesCategorias($("filtro-categoria"), $("filtro-categoria").value, null, true);
  }

  $("mini-contas").addEventListener("click", (e) => {
    const b = e.target.closest("[data-conta]");
    if (!b) return;
    atualizarFiltros();
    $("filtro-conta").value = b.dataset.conta;
    $("filtro-categoria").value = "";
    irPara("extrato");
  });
  function abrirCategoriaNoExtrato(id) {
    atualizarFiltros();
    $("filtro-categoria").value = id;
    $("filtro-conta").value = "";
    irPara("extrato");
  }
  $("barras-categorias").addEventListener("click", (e) => {
    const li = e.target.closest("[data-categoria]");
    if (li) abrirCategoriaNoExtrato(li.dataset.categoria);
  });
  $("barras-categorias").addEventListener("keydown", (e) => {
    const li = e.target.closest("[data-categoria]");
    if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrirCategoriaNoExtrato(li.dataset.categoria); }
  });
  $("lista-extrato").addEventListener("click", (e) => {
    const b = e.target.closest("[data-lancamento]");
    if (b) abrirLancamento(b.dataset.lancamento);
  });
  $("lista-contas").addEventListener("click", (e) => {
    const b = e.target.closest("[data-editar-conta]");
    if (b) abrirConta(b.dataset.editarConta);
  });

  // ---------- Folhas ----------
  const FOLHAS = ["folha-lancamento", "folha-conta", "folha-importar", "folha-categorias", "folha-orcamento", "folha-opcoes"];
  let voltarPara = null; // folha que abriu outra (ex.: importar -> nova conta)
  function abrirFolha(id, deOnde) {
    FOLHAS.forEach((f) => { if (f !== id) $(f).hidden = true; });
    voltarPara = deOnde || null;
    $(id).hidden = false;
    const foco = $(id).querySelector("input:not([type=checkbox]):not([hidden]), select, button:not([data-fechar])");
    if (foco && window.matchMedia("(hover: hover)").matches) setTimeout(() => foco.focus(), 50);
  }
  function fecharFolha(id) {
    $(id).hidden = true;
    if (voltarPara && voltarPara !== id) {
      const v = voltarPara;
      voltarPara = null;
      $(v).hidden = false;
    }
  }
  document.querySelectorAll("[data-fechar]").forEach((b) => {
    b.innerHTML = icone("fechar");
    b.addEventListener("click", () => fecharFolha(b.closest(".zt-folha").id));
  });
  $("abrir-opcoes").innerHTML = icone("opcoes");
  $("abrir-importar").innerHTML = icone("importar");
  $("novo-lancamento").innerHTML = icone("mais");
  document.querySelectorAll("[data-icone]").forEach((el) => (el.innerHTML = icone(el.dataset.icone)));

  // ---------- Diálogo ----------
  let fecharDialogo = null;
  // campos: [{ id, rotulo, tipo }]; devolve os valores (array) ou null se cancelar.
  function perguntar(o) {
    return new Promise((resolve) => {
      $("dialogo-titulo").textContent = o.titulo;
      $("dialogo-texto").innerHTML = o.texto || "";
      $("dialogo-campos").innerHTML = (o.campos || []).map((c, i) =>
        `<label>${esc(c.rotulo)}<input class="zt-campo" id="dialogo-campo-${i}" type="${c.tipo || "text"}" autocomplete="${c.tipo === "password" ? "new-password" : "off"}" maxlength="128"></label>`).join("");
      $("dialogo-erro").textContent = "";
      $("dialogo-ok").textContent = o.ok || "OK";
      $("dialogo-ok").className = "zt-botao zt-botao--principal" + (o.perigo ? " botao-perigo" : "");
      $("dialogo-ok").disabled = false;
      $("dialogo").hidden = false;
      const primeiro = $("dialogo-campo-0");
      setTimeout(() => (primeiro || $("dialogo-ok")).focus(), 50);
      const fim = (valor) => {
        $("dialogo").hidden = true;
        $("form-dialogo").onsubmit = null;
        $("dialogo-cancelar").onclick = null;
        fecharDialogo = null;
        resolve(valor);
      };
      fecharDialogo = fim;
      $("dialogo-cancelar").onclick = () => fim(null);
      $("form-dialogo").onsubmit = async (e) => {
        e.preventDefault();
        const valores = (o.campos || []).map((c, i) => $("dialogo-campo-" + i).value);
        if (o.validar) {
          $("dialogo-ok").disabled = true;
          const erro = await o.validar(valores);
          $("dialogo-ok").disabled = false;
          if (erro) { $("dialogo-erro").textContent = erro; return; }
        }
        fim(valores);
      };
    });
  }
  const confirmar = (titulo, texto, ok, perigo) => perguntar({ titulo, texto, ok, perigo }).then((v) => v !== null);

  // ---------- Lançamento ----------
  let editando = null;
  let tipoAtual = "gasto";
  let categoriaOriginal = null;

  function definirTipo(tipo) {
    tipoAtual = tipo;
    document.querySelectorAll("#tipo-lancamento button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.tipo === tipo)));
    const transf = tipo === "transferencia";
    $("campo-destino").hidden = !transf;
    $("campo-categoria").hidden = transf;
    $("rotulo-conta").textContent = transf ? "Da conta" : "Conta";
    if (!transf) {
      const atual = $("l-categoria").value;
      opcoesCategorias($("l-categoria"), atual, tipo === "gasto" ? ["despesa", "transferencia"] : ["receita", "transferencia"]);
      if (!editando && $("l-categoria").value === C.TRANSFERENCIA) $("l-categoria").selectedIndex = 0;
    }
    atualizarLembrar();
  }
  document.querySelectorAll("#tipo-lancamento button").forEach((b) => b.addEventListener("click", () => {
    if (editando && editando.transferencia) return;
    definirTipo(b.dataset.tipo);
  }));

  function atualizarLembrar() {
    const mostrar = !!editando && !editando.transferencia && tipoAtual !== "transferencia" && $("l-categoria").value !== categoriaOriginal;
    $("campo-lembrar").hidden = !mostrar;
    if (mostrar && !$("l-palavra").value) $("l-palavra").value = C.sugerirPalavra(editando.descricao);
  }
  $("l-categoria").addEventListener("change", atualizarLembrar);
  // Sugere a categoria enquanto a pessoa digita a descrição de um lançamento novo.
  $("l-descricao").addEventListener("input", () => {
    if (editando || tipoAtual === "transferencia" || $("l-categoria").dataset.escolhida) return;
    const sugestao = C.categorizar(estado, $("l-descricao").value, tipoAtual === "gasto" ? -1 : 1);
    if ([...$("l-categoria").options].some((o) => o.value === sugestao)) $("l-categoria").value = sugestao;
  });
  $("l-categoria").addEventListener("input", () => ($("l-categoria").dataset.escolhida = "1"));

  function abrirLancamento(id, contaInicial) {
    if (!estado.contas.length) return abrirConta();
    editando = id ? estado.lancamentos.find((l) => l.id === id) : null;
    if (id && !editando) return;
    $("form-lancamento").reset();
    delete $("l-categoria").dataset.escolhida;
    $("l-erro").textContent = "";
    $("l-palavra").value = "";
    $("l-lembrar").checked = true;
    $("lancamento-titulo").textContent = editando ? "Editar lançamento" : "Novo lançamento";
    $("l-apagar").hidden = !editando;
    opcoesContas($("l-conta"), editando ? editando.conta : contaInicial || $("filtro-conta").value || contasAtivas()[0]?.id);
    opcoesContas($("l-destino"));
    if (editando) {
      const l = editando;
      categoriaOriginal = l.categoria;
      opcoesCategorias($("l-categoria"), l.categoria);
      definirTipo(l.transferencia ? "transferencia" : l.valor >= 0 ? "entrada" : "gasto");
      $("l-categoria").value = l.categoria;
      $("l-valor").value = D.paraCampo(l.valor);
      $("l-descricao").value = l.descricao;
      $("l-data").value = l.data;
      $("l-nota").value = l.nota || "";
      if (l.transferencia) {
        const par = estado.lancamentos.find((x) => x.transferencia === l.transferencia && x.id !== l.id);
        const saida = l.valor < 0 ? l : par;
        const entrada = l.valor < 0 ? par : l;
        if (saida) $("l-conta").value = saida.conta;
        if (entrada) $("l-destino").value = entrada.conta;
      }
      const origens = { ofx: "Veio de um extrato OFX.", csv: "Veio de uma planilha CSV.", arquivo: "Veio de um extrato." };
      $("l-origem").textContent = origens[l.origem] || "";
      $("l-origem").hidden = !origens[l.origem];
      atualizarLembrar();
    } else {
      categoriaOriginal = null;
      opcoesCategorias($("l-categoria"), null, ["despesa", "transferencia"]);
      definirTipo("gasto");
      $("l-data").value = mes === hoje().slice(0, 7) ? hoje() : mes + "-01";
      $("l-origem").hidden = true;
      const segunda = contasAtivas()[1];
      if (segunda) $("l-destino").value = segunda.id;
    }
    abrirFolha("folha-lancamento");
  }
  $("novo-lancamento").addEventListener("click", () => abrirLancamento());

  $("form-lancamento").addEventListener("submit", (e) => {
    e.preventDefault();
    const valor = D.lerValor($("l-valor").value);
    const data = $("l-data").value;
    const descricao = $("l-descricao").value.trim();
    if (valor === null || valor === 0) { $("l-erro").textContent = "Digite um valor, como 25,90."; $("l-valor").focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) { $("l-erro").textContent = "Escolha a data."; return; }
    const v = Math.abs(valor);
    const contaId = $("l-conta").value;
    if (tipoAtual === "transferencia") {
      const destino = $("l-destino").value;
      if (!destino || destino === contaId) { $("l-erro").textContent = "Escolha duas contas diferentes."; return; }
      if (editando) {
        // Uma transferência editada (ou um lançamento que virou transferência) é refeita como par.
        apagarLancamentos(editando.transferencia ? estado.lancamentos.filter((x) => x.transferencia === editando.transferencia) : [editando]);
      }
      const par = C.transferir(estado, contaId, destino, v, data, descricao);
      par.forEach((x) => (x.nota = $("l-nota").value.slice(0, 500)));
      destacar = new Set(par.map((x) => x.id));
    } else {
      const sinal = tipoAtual === "gasto" ? -1 : 1;
      const categoriaId = $("l-categoria").value;
      if (editando) {
        Object.assign(editando, { conta: contaId, data, valor: sinal * v, descricao: descricao || editando.descricao, nota: $("l-nota").value.slice(0, 500) });
        if (categoriaId !== editando.categoria) { editando.categoria = categoriaId; editando.manual = true; }
        if (!$("campo-lembrar").hidden && $("l-lembrar").checked) {
          const palavra = $("l-palavra").value.trim();
          if (palavra) {
            criarRegra(palavra, categoriaId);
            const mudou = C.reaplicarRegras(estado);
            if (mudou) setTimeout(() => ZT.aviso(`Regra criada. ${mudou === 1 ? "Mais 1 lançamento mudou" : "Mais " + mudou + " lançamentos mudaram"} de categoria.`), 50);
          }
        }
        destacar = new Set([editando.id]);
      } else {
        const l = C.novoLancamento(estado, { conta: contaId, data, valor: sinal * v, descricao, categoria: $("l-categoria").dataset.escolhida ? categoriaId : null, nota: $("l-nota").value });
        if (!$("l-categoria").dataset.escolhida) l.categoria = categoriaId; // o que estava no campo, sugerido ou não
        destacar = new Set([l.id]);
      }
    }
    salvar();
    fecharFolha("folha-lancamento");
    mes = data.slice(0, 7);
    if (tela === "contas") tela = "extrato";
    render();
  });

  function apagarLancamentos(lista) {
    const ids = new Set(lista.map((l) => l.id));
    estado.lancamentos = estado.lancamentos.filter((l) => !ids.has(l.id));
  }

  $("l-apagar").addEventListener("click", () => {
    if (!editando) return;
    const lista = editando.transferencia ? estado.lancamentos.filter((x) => x.transferencia === editando.transferencia) : [editando];
    apagarLancamentos(lista);
    salvar();
    fecharFolha("folha-lancamento");
    render();
    ZT.aviso(lista.length > 1 ? "Transferência apagada." : "Lançamento apagado.", "Desfazer", () => {
      estado.lancamentos.push(...lista);
      salvar();
      render();
    });
  });

  // ---------- Contas ----------
  let contaEditando = null;
  $("c-tipo").innerHTML = Object.entries(C.TIPOS_CONTA).map(([id, nome]) => `<option value="${id}">${esc(nome)}</option>`).join("");
  let aoCriarConta = null;

  function abrirConta(id, depois, sugestao) {
    contaEditando = id ? conta(id) : null;
    aoCriarConta = depois || null;
    $("form-conta").reset();
    $("c-erro").textContent = "";
    $("conta-titulo").textContent = contaEditando ? "Editar conta" : "Nova conta";
    $("c-apagar").hidden = !contaEditando;
    const s = sugestao || {};
    $("c-nome").value = contaEditando ? contaEditando.nome : s.nome || "";
    $("c-banco").value = contaEditando ? contaEditando.banco : s.banco || "";
    $("c-tipo").value = contaEditando ? contaEditando.tipo : s.tipo || "corrente";
    $("c-saldo").value = contaEditando && contaEditando.saldoInicial ? (contaEditando.saldoInicial < 0 ? "-" : "") + D.paraCampo(contaEditando.saldoInicial) : "";
    if (contaEditando) {
      $("c-resumo").textContent = "Saldo hoje: " + D.formatar(C.saldoConta(estado, contaEditando.id)) + ".";
      $("c-resumo").hidden = false;
    } else $("c-resumo").hidden = true;
    abrirFolha("folha-conta", depois ? "folha-importar" : null);
  }
  $("nova-conta").addEventListener("click", () => abrirConta());
  $("vazio-conta").addEventListener("click", () => abrirConta());

  $("form-conta").addEventListener("submit", (e) => {
    e.preventDefault();
    const nome = $("c-nome").value.trim();
    if (!nome) { $("c-erro").textContent = "Dê um nome para a conta."; $("c-nome").focus(); return; }
    const textoSaldo = $("c-saldo").value.trim();
    const saldo = textoSaldo ? D.lerValor(textoSaldo) : 0;
    if (saldo === null) { $("c-erro").textContent = "O saldo precisa ser um valor, como 1.250,00 ou -300,00."; return; }
    const dados = { nome: nome.slice(0, 40), banco: $("c-banco").value.trim().slice(0, 40), tipo: $("c-tipo").value, saldoInicial: saldo };
    let id;
    if (contaEditando) {
      Object.assign(contaEditando, dados);
      id = contaEditando.id;
    } else {
      id = C.novoId();
      estado.contas.push({ id, arquivada: false, numero: "", ...dados });
    }
    salvar();
    const depois = aoCriarConta;
    aoCriarConta = null;
    voltarPara = null;
    $("folha-conta").hidden = true;
    render();
    if (depois) depois(id);
  });

  $("c-apagar").addEventListener("click", async () => {
    if (!contaEditando) return;
    const c = contaEditando;
    const lancs = estado.lancamentos.filter((l) => l.conta === c.id);
    if (lancs.length) {
      const ok = await confirmar("Apagar a conta " + c.nome + "?", `<p>Os <strong>${lancs.length} lançamentos</strong> dela também saem do app. Dá para desfazer logo depois, pelo aviso.</p>`, "Apagar conta", true);
      if (!ok) return;
    }
    // Transferências com outras contas perdem o par: o lado da outra conta continua, como lançamento comum.
    const pares = new Set(lancs.filter((l) => l.transferencia).map((l) => l.transferencia));
    const orfaos = estado.lancamentos.filter((l) => l.conta !== c.id && pares.has(l.transferencia));
    const posicao = estado.contas.indexOf(c);
    estado.contas = estado.contas.filter((x) => x !== c);
    apagarLancamentos(lancs);
    orfaos.forEach((l) => delete l.transferencia);
    salvar();
    $("folha-conta").hidden = true;
    render();
    ZT.aviso("Conta " + c.nome + " apagada.", "Desfazer", () => {
      estado.contas.splice(posicao, 0, c);
      estado.lancamentos.push(...lancs);
      orfaos.forEach((l) => {
        const par = lancs.find((x) => x.transferencia && x.valor === -l.valor && x.data === l.data);
        if (par) l.transferencia = par.transferencia;
      });
      salvar();
      render();
    });
  });

  // ---------- Importar extrato ----------
  let importacao = null; // { contaId, tipo: "ofx"|"csv", ofx, linhas, transacoes, nomeArquivo }

  function abrirImportar(contaId) {
    importacao = null;
    opcoesContas($("i-conta"), contaId || $("filtro-conta").value || contasAtivas()[0]?.id, false, true);
    if (!contasAtivas().length) $("i-conta").value = "__nova";
    mostrarPasso("arquivo");
    abrirFolha("folha-importar");
  }
  function mostrarPasso(p) {
    $("passo-arquivo").hidden = p !== "arquivo";
    $("passo-colunas").hidden = p !== "colunas";
    $("passo-conferir").hidden = p === "arquivo";
    $("i-erro").textContent = "";
  }
  $("abrir-importar").addEventListener("click", () => abrirImportar());
  $("vazio-importar").addEventListener("click", () => abrirImportar());
  $("op-importar").addEventListener("click", () => abrirImportar());
  $("i-outro").addEventListener("click", () => { importacao = null; mostrarPasso("arquivo"); });

  function lerArquivo() {
    return new Promise((resolve) => {
      const entrada = document.createElement("input");
      entrada.type = "file";
      entrada.accept = ".ofx,.qfx,.csv,.txt,text/csv,text/plain,application/x-ofx,application/vnd.ms-excel";
      entrada.addEventListener("change", () => {
        const arquivo = entrada.files && entrada.files[0];
        if (!arquivo) return resolve(null);
        if (arquivo.size > 15 * 1024 * 1024) { ZT.aviso("Arquivo grande demais (máximo 15 MB)."); return resolve(null); }
        const leitor = new FileReader();
        leitor.onload = () => resolve({ nome: arquivo.name, texto: E.decodificar(new Uint8Array(leitor.result)) });
        leitor.onerror = () => { ZT.aviso("Não consegui abrir o arquivo."); resolve(null); };
        leitor.readAsArrayBuffer(arquivo);
      });
      document.body.appendChild(entrada);
      entrada.style.display = "none";
      entrada.click();
      setTimeout(() => entrada.remove(), 60000);
    });
  }

  $("i-escolher").addEventListener("click", async () => {
    const arquivo = await lerArquivo();
    if (arquivo) processarArquivo(arquivo.nome, arquivo.texto);
  });
  // Para os testes e para quem arrasta um arquivo na janela do computador.
  document.addEventListener("dragover", (e) => { if (!$("folha-importar").hidden) e.preventDefault(); });
  document.addEventListener("drop", (e) => {
    if ($("folha-importar").hidden) return;
    e.preventDefault();
    const arquivo = e.dataTransfer && e.dataTransfer.files[0];
    if (!arquivo) return;
    arquivo.arrayBuffer().then((b) => processarArquivo(arquivo.name, E.decodificar(new Uint8Array(b))));
  });

  function processarArquivo(nome, texto) {
    $("i-erro").textContent = "";
    if (/^%PDF/.test(texto) || /\.pdf$/i.test(nome)) return ZT.aviso("PDF ainda não dá para ler. No banco, escolha OFX ou CSV.");
    if (/\.xlsx?$/i.test(nome) || /^PK/.test(texto)) return ZT.aviso("Planilha do Excel não dá para ler. Salve como CSV ou escolha OFX no banco.");
    if (E.ehOFX(texto)) {
      let ofx;
      try { ofx = E.lerOFX(texto); } catch (e) { return ZT.aviso("Não consegui ler esse OFX."); }
      if (!ofx.transacoes.length) return ZT.aviso("Esse extrato não tem lançamentos.");
      importacao = { tipo: "ofx", ofx, transacoes: ofx.transacoes, nomeArquivo: nome };
    } else {
      const linhas = E.lerCSV(texto);
      if (linhas.length < 2) return ZT.aviso("Esse arquivo não parece um extrato. Escolha OFX ou CSV.");
      const mapa = E.adivinharColunas(linhas);
      importacao = { tipo: "csv", linhas, mapa, nomeArquivo: nome };
      prepararColunas();
    }
    escolherContaEConferir();
  }

  function escolherContaEConferir() {
    if ($("i-conta").value === "__nova") {
      const o = importacao.ofx;
      const sugestao = o ? { nome: nomeBanco(o.conta.banco) || "", banco: nomeBanco(o.conta.banco), tipo: o.conta.tipo } : {};
      // Esconde a folha de importação enquanto cria a conta; depois volta para conferir.
      abrirConta(null, (id) => {
        opcoesContas($("i-conta"), id, false, true);
        $("folha-importar").hidden = false;
        conferir();
      }, sugestao);
      return;
    }
    conferir();
  }

  // Códigos de banco mais comuns no OFX (número da COMPE).
  const BANCOS = { "001": "Banco do Brasil", "033": "Santander", "077": "Inter", "104": "Caixa", "237": "Bradesco", "260": "Nubank", "290": "PagBank",
    "323": "Mercado Pago", "336": "C6 Bank", "341": "Itaú", "380": "PicPay", "403": "Cora", "422": "Safra", "748": "Sicredi", "756": "Sicoob", "212": "Banco Original", "655": "Neon" };
  function nomeBanco(codigo) {
    const c = String(codigo || "").replace(/^0+/, "").padStart(3, "0");
    return BANCOS[c] || (/[a-z]/i.test(codigo || "") ? String(codigo).slice(0, 40) : "");
  }

  function prepararColunas() {
    const { linhas, mapa } = importacao;
    const cab = mapa.linhaCabecalho >= 0 ? linhas[mapa.linhaCabecalho] : null;
    const largura = Math.max(...linhas.slice(0, 30).map((l) => l.length));
    const exemplo = linhas[mapa.linhaCabecalho + 1] || [];
    let opcoes = '<option value="-1">(nenhuma)</option>';
    for (let i = 0; i < largura; i++) {
      const nome = cab && cab[i] ? cab[i] : "Coluna " + (i + 1);
      const ex = exemplo[i] ? " (" + exemplo[i].slice(0, 18) + ")" : "";
      opcoes += `<option value="${i}">${esc(nome + ex)}</option>`;
    }
    for (const campo of ["data", "descricao", "valor", "entrada", "saida"]) {
      $("i-col-" + campo).innerHTML = opcoes;
      $("i-col-" + campo).value = String(mapa[campo]);
    }
    $("i-formato").value = E.adivinharFormatoData(linhas.slice(mapa.linhaCabecalho + 1, mapa.linhaCabecalho + 60).map((l) => l[mapa.data]));
    if (linhas.slice(mapa.linhaCabecalho + 1).some((l) => /^\d{4}/.test(l[mapa.data] || ""))) $("i-formato").value = "amd";
    $("i-inverter").checked = false;
  }
  ["i-col-data", "i-col-descricao", "i-col-valor", "i-col-entrada", "i-col-saida", "i-formato", "i-inverter"].forEach((id) =>
    $(id).addEventListener("change", () => {
      if (!importacao || importacao.tipo !== "csv") return;
      const m = importacao.mapa;
      for (const campo of ["data", "descricao", "valor", "entrada", "saida"]) m[campo] = Number($("i-col-" + campo).value);
      conferir();
    }));

  function conferir() {
    if (!importacao) return;
    const contaId = $("i-conta").value;
    if (!conta(contaId)) { mostrarPasso("arquivo"); return; }
    importacao.contaId = contaId;
    let ignoradas = 0;
    if (importacao.tipo === "csv") {
      const m = importacao.mapa;
      if (m.data < 0 || (m.valor < 0 && m.entrada < 0 && m.saida < 0)) {
        importacao.transacoes = [];
      } else {
        const r = E.transacoesDoCSV(importacao.linhas, { ...m, formatoData: $("i-formato").value, inverter: $("i-inverter").checked });
        importacao.transacoes = r.transacoes;
        ignoradas = r.ignoradas;
      }
      mostrarPasso("colunas");
    } else {
      mostrarPasso("ofx");
    }
    // Simula a importação numa cópia para saber o que é novo e o que já estava.
    const copia = { ...estado, lancamentos: estado.lancamentos.slice(), contas: estado.contas };
    const sim = C.importar(copia, contaId, importacao.transacoes, importacao.tipo);
    importacao.novos = sim.novos;
    const novosSet = new Set(sim.adicionados.map((l) => [l.data, l.valor, l.descricao].join("|")));
    const nomeConta = conta(contaId).nome;
    if (!importacao.transacoes.length) {
      $("i-resumo").textContent = "Nenhum lançamento encontrado";
      $("i-detalhe").textContent = importacao.tipo === "csv" ? "Confira acima qual coluna é a data e qual é o valor." : "";
    } else {
      $("i-resumo").textContent = sim.novos === 0 ? "Tudo já estava no app" : (sim.novos === 1 ? "1 lançamento novo" : sim.novos + " lançamentos novos");
      const datas = importacao.transacoes.map((t) => t.data).sort();
      const partes = [`Para a conta ${nomeConta}`, `de ${dataCurta(datas[0])} a ${dataCurta(datas[datas.length - 1])}`];
      if (sim.repetidos) partes.push(sim.repetidos === 1 ? "1 já estava e fica de fora" : sim.repetidos + " já estavam e ficam de fora");
      if (ignoradas) partes.push(ignoradas === 1 ? "1 linha sem data ou valor ignorada" : ignoradas + " linhas sem data ou valor ignoradas");
      $("i-detalhe").textContent = partes.join(", ") + ".";
    }
    // Saldo do OFX: oferece ajustar o saldo inicial para bater com o banco.
    const saldo = importacao.tipo === "ofx" && importacao.ofx.saldo;
    $("i-ajuste-linha").hidden = !saldo || !sim.novos;
    if (saldo) {
      $("i-ajuste-texto").textContent = `Ajustar o saldo da conta para ${D.formatar(saldo.valor)}, como no banco${saldo.data ? " em " + dataCurta(saldo.data) : ""}`;
      $("i-ajustar").checked = !estado.lancamentos.some((l) => l.conta === contaId);
    }
    const mostrar = importacao.transacoes.slice().sort((a, b) => (a.data < b.data ? 1 : -1));
    $("i-previa").innerHTML = mostrar.slice(0, 8).map((t) => {
      const novo = novosSet.has([t.data, t.valor, String(t.descricao).slice(0, 200)].join("|"));
      const cat = categoria(C.categorizar(estado, t.descricao, t.valor));
      return `<li class="${novo ? "" : "repetido"}"><time>${dataCurta(t.data)}</time><span title="${esc(cat.nome)}">${esc(t.descricao)}</span><span class="${t.valor >= 0 ? "valor entrada" : "valor"}">${D.formatar(t.valor, { sinal: true })}</span></li>`;
    }).join("") + (mostrar.length > 8 ? `<li class="mais">e mais ${mostrar.length - 8}</li>` : "");
    $("i-confirmar").disabled = !sim.novos;
    $("i-confirmar").textContent = sim.novos ? (sim.novos === 1 ? "Importar 1 lançamento" : "Importar " + sim.novos + " lançamentos") : "Nada para importar";
  }
  $("i-conta").addEventListener("change", () => {
    if (!importacao) return;
    escolherContaEConferir();
  });

  $("i-confirmar").addEventListener("click", () => {
    if (!importacao || !importacao.novos) return;
    const contaId = importacao.contaId;
    const r = C.importar(estado, contaId, importacao.transacoes, importacao.tipo);
    const saldo = importacao.tipo === "ofx" && importacao.ofx.saldo;
    if (saldo && $("i-ajustar").checked) {
      const c = conta(contaId);
      const ate = saldo.data || hoje();
      c.saldoInicial = 0;
      c.saldoInicial = saldo.valor - C.saldoConta(estado, contaId, ate);
    }
    const o = importacao.ofx;
    if (o && o.conta.numero && !conta(contaId).numero) conta(contaId).numero = o.conta.numero.slice(0, 40);
    salvar();
    destacar = new Set(r.adicionados.map((l) => l.id));
    const ultimo = r.adicionados.map((l) => l.data).sort().pop();
    if (ultimo) mes = ultimo.slice(0, 7);
    importacao = null;
    $("folha-importar").hidden = true;
    atualizarFiltros();
    $("filtro-conta").value = contaId;
    $("filtro-categoria").value = "";
    $("busca").value = "";
    tela = "extrato";
    render();
    ZT.aviso(r.novos === 1 ? "1 lançamento importado." : r.novos + " lançamentos importados.", "Desfazer", () => {
      apagarLancamentos(r.adicionados);
      salvar();
      render();
    });
  });

  // ---------- Categorias e regras ----------
  function criarRegra(palavra, categoriaId) {
    const p = palavra.trim().slice(0, 60);
    const n = C.normalizar(p);
    if (!n) return false;
    const existente = estado.regras.find((r) => C.normalizar(r.palavra) === n);
    if (existente) existente.categoria = categoriaId;
    else estado.regras.unshift({ id: C.novoId(), palavra: p, categoria: categoriaId });
    return true;
  }

  function renderCategorias() {
    opcoesCategorias($("r-categoria"), $("r-categoria").value || "alimentacao");
    const termo = C.normalizar($("busca-regras").value);
    const regras = estado.regras.filter((r) => !termo || C.normalizar(r.palavra + " " + categoria(r.categoria).nome).includes(termo));
    $("lista-regras").innerHTML = regras.map((r) => `<li><span><b>${esc(r.palavra)}</b> <i>→ ${esc(categoria(r.categoria).nome)}</i></span>
      <button class="zt-icone-botao" type="button" data-apagar-regra="${esc(r.id)}" aria-label="Apagar a regra ${esc(r.palavra)}">${icone("lixeira")}</button></li>`).join("")
      || '<li><span class="zt-apoio">Nenhuma regra com esse nome.</span></li>';
    const usos = new Map();
    for (const l of estado.lancamentos) usos.set(l.categoria, (usos.get(l.categoria) || 0) + 1);
    const tipos = { despesa: "Gasto", receita: "Entrada", transferencia: "Não conta como gasto nem entrada" };
    $("lista-categorias").innerHTML = estado.categorias.map((c) => `<li class="categoria-linha">
      <span class="icone-cat">${icone(c.icone)}</span>
      <span class="lancamento-textos"><strong>${esc(c.nome)}</strong><small>${tipos[c.tipo]} · ${usos.get(c.id) || 0} lançamentos</small></span>
      <button class="zt-icone-botao" type="button" data-editar-categoria="${esc(c.id)}" aria-label="Renomear ${esc(c.nome)}">${icone("editar")}</button>
      ${c.id === C.TRANSFERENCIA ? "" : `<button class="zt-icone-botao" type="button" data-apagar-categoria="${esc(c.id)}" aria-label="Apagar ${esc(c.nome)}">${icone("lixeira")}</button>`}
    </li>`).join("");
  }
  $("op-categorias").addEventListener("click", () => { renderCategorias(); abrirFolha("folha-categorias"); });
  $("busca-regras").addEventListener("input", renderCategorias);
  $("form-regra").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!criarRegra($("r-palavra").value, $("r-categoria").value)) { $("r-palavra").focus(); return; }
    $("r-palavra").value = "";
    salvar();
    renderCategorias();
    ZT.aviso("Regra salva. Use o botão abaixo para aplicar nos lançamentos antigos.");
  });
  $("lista-regras").addEventListener("click", (e) => {
    const b = e.target.closest("[data-apagar-regra]");
    if (!b) return;
    const i = estado.regras.findIndex((r) => r.id === b.dataset.apagarRegra);
    if (i < 0) return;
    const [r] = estado.regras.splice(i, 1);
    salvar();
    renderCategorias();
    ZT.aviso("Regra " + r.palavra + " apagada.", "Desfazer", () => { estado.regras.splice(i, 0, r); salvar(); renderCategorias(); });
  });
  $("reaplicar").addEventListener("click", () => {
    const antes = estado.lancamentos.map((l) => [l, l.categoria]);
    const n = C.reaplicarRegras(estado);
    salvar();
    render();
    renderCategorias();
    if (!n) return ZT.aviso("Nenhum lançamento mudou. Os que você escolheu à mão ficam como estão.");
    ZT.aviso(n === 1 ? "1 lançamento mudou de categoria." : n + " lançamentos mudaram de categoria.", "Desfazer", () => {
      antes.forEach(([l, c]) => (l.categoria = c));
      salvar(); render(); renderCategorias();
    });
  });
  $("form-categoria").addEventListener("submit", (e) => {
    e.preventDefault();
    const nome = $("nc-nome").value.trim().slice(0, 40);
    if (!nome) { $("nc-nome").focus(); return; }
    if (estado.categorias.some((c) => C.normalizar(c.nome) === C.normalizar(nome))) { ZT.aviso("Já existe uma categoria com esse nome."); return; }
    const tipo = $("nc-tipo").value;
    const usados = new Set(estado.categorias.map((c) => c.icone));
    const ic = ICONES_LIVRES.find((x) => !usados.has(x)) || "pontos";
    estado.categorias.push({ id: C.novoId(), nome, icone: tipo === "receita" ? "entrada" : ic, tipo });
    $("nc-nome").value = "";
    salvar();
    renderCategorias();
  });
  $("lista-categorias").addEventListener("click", async (e) => {
    const editar = e.target.closest("[data-editar-categoria]");
    const apagar = e.target.closest("[data-apagar-categoria]");
    if (editar) {
      const c = categoria(editar.dataset.editarCategoria);
      setTimeout(() => ($("dialogo-campo-0").value = c.nome), 0);
      const v = await perguntar({ titulo: "Renomear categoria", campos: [{ rotulo: "Nome" }], ok: "Salvar",
        validar: ([n]) => (n.trim() ? null : "Digite um nome.") });
      if (!v) return;
      c.nome = v[0].trim().slice(0, 40);
      salvar(); renderCategorias(); render();
    }
    if (apagar) {
      const c = categoria(apagar.dataset.apagarCategoria);
      const lancs = estado.lancamentos.filter((l) => l.categoria === c.id);
      const destino = c.tipo === "receita" ? "outras-entradas" : "outros";
      const destinoFinal = estado.categorias.some((x) => x.id === destino && x.id !== c.id) ? destino : null;
      if (lancs.length && !destinoFinal) return ZT.aviso("Mova os lançamentos dessa categoria antes de apagar.");
      const nomeDestino = destinoFinal ? categoria(destinoFinal).nome : "";
      if (lancs.length && !(await confirmar("Apagar " + c.nome + "?", `<p>${lancs.length === 1 ? "O lançamento dela vai" : "Os " + lancs.length + " lançamentos dela vão"} para <strong>${esc(nomeDestino)}</strong>. As regras e o orçamento dela saem.</p>`, "Apagar", true))) return;
      const posicao = estado.categorias.indexOf(c);
      const regras = estado.regras.filter((r) => r.categoria === c.id);
      const limite = estado.orcamentos[c.id];
      estado.categorias.splice(posicao, 1);
      estado.regras = estado.regras.filter((r) => r.categoria !== c.id);
      delete estado.orcamentos[c.id];
      lancs.forEach((l) => (l.categoria = destinoFinal));
      salvar(); renderCategorias(); render();
      ZT.aviso("Categoria " + c.nome + " apagada.", "Desfazer", () => {
        estado.categorias.splice(posicao, 0, c);
        estado.regras.push(...regras);
        if (limite) estado.orcamentos[c.id] = limite;
        lancs.forEach((l) => (l.categoria = c.id));
        salvar(); renderCategorias(); render();
      });
    }
  });

  // ---------- Orçamento ----------
  function abrirOrcamento() {
    $("lista-orcamento").innerHTML = estado.categorias.filter((c) => c.tipo === "despesa").map((c) => {
      const v = estado.orcamentos[c.id];
      return `<li><span class="icone-cat">${icone(c.icone)}</span><label for="orc-${esc(c.id)}">${esc(c.nome)}</label>
        <input class="zt-campo" id="orc-${esc(c.id)}" data-orcamento="${esc(c.id)}" inputmode="decimal" placeholder="Sem limite" maxlength="16" value="${v ? D.paraCampo(v) : ""}"></li>`;
    }).join("");
    abrirFolha("folha-orcamento");
  }
  $("definir-orcamento").addEventListener("click", abrirOrcamento);
  $("op-orcamento").addEventListener("click", abrirOrcamento);
  $("lista-orcamento").addEventListener("change", (e) => {
    const campo = e.target.closest("[data-orcamento]");
    if (!campo) return;
    const v = campo.value.trim() ? D.lerValor(campo.value) : null;
    if (v === null || v <= 0) { delete estado.orcamentos[campo.dataset.orcamento]; campo.value = ""; }
    else { estado.orcamentos[campo.dataset.orcamento] = Math.abs(v); campo.value = D.paraCampo(v); }
    salvar();
    render();
  });

  // ---------- Arquivos: planilha e backup ----------
  function dataArquivo() {
    return hoje();
  }
  async function salvarArquivo(nome, texto, tipo) {
    const plugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Arquivo;
    if (ZT.nativo && plugin) {
      const r = await plugin.salvar({ nome, texto });
      return nome + " salvo em " + r.local + ".";
    }
    if (ZT.nativo) {
      await navigator.clipboard.writeText(texto);
      return "Copiado. Cole num arquivo para guardar.";
    }
    const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
    const a = document.createElement("a");
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return nome + " salvo.";
  }

  $("op-planilha").addEventListener("click", async () => {
    if (!estado.lancamentos.length) return ZT.aviso("Ainda não há lançamentos para exportar.");
    try {
      ZT.aviso(await salvarArquivo("carteira-lancamentos-" + dataArquivo() + ".csv", C.exportarCSV(estado), "text/csv"));
    } catch (e) {
      ZT.aviso("Não consegui salvar a planilha.");
    }
  });

  $("op-backup").addEventListener("click", async () => {
    if (!estado.contas.length) return ZT.aviso("Ainda não há dados para guardar.");
    const v = await perguntar({
      titulo: "Fazer backup",
      texto: "<p>O arquivo leva contas, lançamentos, regras e orçamento. Com senha, ele vai cifrado e só abre com ela. <strong>Sem a senha, o backup não abre</strong>, então anote num lugar seguro.</p><p>Deixe em branco para um arquivo sem senha (qualquer pessoa com o arquivo consegue ler).</p>",
      campos: [{ rotulo: "Senha (mínimo 8 caracteres)", tipo: "password" }, { rotulo: "Repita a senha", tipo: "password" }],
      ok: "Salvar backup",
      validar: ([s1, s2]) => {
        if (!s1 && !s2) return null;
        if (s1.length < 8) return "A senha precisa ter pelo menos 8 caracteres.";
        if (s1 !== s2) return "As duas senhas estão diferentes.";
        return null;
      },
    });
    if (!v) return;
    try {
      const conteudo = v[0] ? await Cofre.criarBackup(estado, v[0]) : { formato: "zinidtech-carteira", versao: 1, criado: new Date().toISOString(), dados: estado };
      ZT.aviso(await salvarArquivo("carteira-backup-" + dataArquivo() + ".json", JSON.stringify(conteudo, null, 2), "application/json"));
    } catch (e) {
      ZT.aviso("Não consegui salvar o backup.");
    }
  });

  $("op-restaurar").addEventListener("click", async () => {
    const obj = await ZT.importar();
    if (!obj) return;
    let dados = null;
    try {
      if (Cofre.ehBackupCifrado(obj)) {
        const v = await perguntar({
          titulo: "Backup com senha", campos: [{ rotulo: "Senha do backup", tipo: "password" }], ok: "Abrir",
          validar: async ([s]) => {
            try { dados = await Cofre.abrirBackup(obj, s); return null; } catch (e) { return e.message === "senha" ? "Senha errada." : "Esse arquivo não é um backup da Carteira."; }
          },
        });
        if (!v) return;
      } else {
        dados = obj.formato === "zinidtech-carteira" ? obj.dados : obj;
      }
      const novo = C.limparEstado(dados);
      const ok = !estado.contas.length || await confirmar("Trocar os dados deste aparelho?",
        `<p>O backup tem <strong>${novo.contas.length} contas e ${novo.lancamentos.length} lançamentos</strong>. O que está no app agora sai, mas dá para desfazer logo depois, pelo aviso.</p>`, "Restaurar", true);
      if (!ok) return;
      const antigo = estado;
      estado = novo;
      salvar();
      $("folha-opcoes").hidden = true;
      tela = "resumo";
      mes = hoje().slice(0, 7);
      render();
      ZT.aviso("Backup restaurado.", "Desfazer", () => { estado = antigo; salvar(); render(); });
    } catch (e) {
      ZT.aviso("Esse arquivo não é um backup da Carteira.");
    }
  });

  $("op-apagar-tudo").addEventListener("click", async () => {
    if (!estado.contas.length && !estado.lancamentos.length) return ZT.aviso("Não há dados para apagar.");
    const ok = await confirmar("Apagar todos os dados?", "<p>Contas, lançamentos, regras e orçamento saem deste aparelho. Faça um backup antes se quiser guardar.</p>", "Apagar tudo", true);
    if (!ok) return;
    const antigo = estado;
    estado = C.estadoInicial();
    salvar();
    $("folha-opcoes").hidden = true;
    tela = "resumo";
    render();
    ZT.aviso("Dados apagados.", "Desfazer", () => { estado = antigo; salvar(); render(); });
  });

  $("abrir-opcoes").addEventListener("click", () => abrirFolha("folha-opcoes"));

  // ---------- Teclado e botão voltar ----------
  function fecharAberto() {
    if (!$("dialogo").hidden) { fecharDialogo && fecharDialogo(null); return true; }
    const aberta = FOLHAS.find((f) => !$(f).hidden);
    if (aberta) { fecharFolha(aberta); return true; }
    return false;
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") fecharAberto(); });
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
    window.Capacitor.Plugins.App.addListener("backButton", () => {
      if (!fecharAberto()) window.Capacitor.Plugins.App.exitApp();
    });
  }

  // O destaque dos lançamentos novos some depois de um tempo.
  setInterval(() => { if (destacar.size) { destacar = new Set(); if (tela === "extrato") renderExtrato(); } }, 8000);

  atualizarFiltros();
  render();
  window.__carteira = { estado: () => estado, processarArquivo }; // usado pelos testes de tela
})();
