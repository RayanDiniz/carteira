// Valores em reais. Tudo é guardado em centavos (número inteiro), para a soma nunca errar por arredondamento.
// Usado pelo app (window.Dinheiro) e pelos testes (require).
(function (raiz) {
  "use strict";

  // Lê um valor escrito de vários jeitos: "1.234,56", "1234.56", "-R$ 10,00", "(10,00)", "10,00-", "1,234.56", "R$ 7".
  // Devolve centavos (inteiro) ou null se não for um valor.
  function lerValor(entrada) {
    if (typeof entrada === "number") return Number.isFinite(entrada) ? Math.round(entrada * 100) : null;
    let s = String(entrada == null ? "" : entrada).trim();
    if (!s) return null;
    let negativo = false;
    if (/^\(.*\)$/.test(s)) { negativo = true; s = s.slice(1, -1); }
    s = s.replace(/R\$|BRL|\s|\u00a0/gi, "");
    if (/^[-−–]/.test(s)) { negativo = !negativo; s = s.slice(1); }
    else if (/^\+/.test(s)) s = s.slice(1);
    if (/[-−–]$/.test(s)) { negativo = !negativo; s = s.slice(0, -1); }
    if (/^[DC]$/i.test(s.slice(-1)) && /\d/.test(s.slice(-2, -1))) { // "10,00 D" (débito) ou "10,00 C"
      if (/D$/i.test(s)) negativo = !negativo;
      s = s.slice(0, -1);
    }
    if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
    const ultimoPonto = s.lastIndexOf(".");
    const ultimaVirgula = s.lastIndexOf(",");
    let inteiro, fracao = "";
    if (ultimoPonto >= 0 && ultimaVirgula >= 0) {
      const sep = Math.max(ultimoPonto, ultimaVirgula);
      inteiro = s.slice(0, sep).replace(/[.,]/g, "");
      fracao = s.slice(sep + 1);
    } else if (ultimaVirgula >= 0 || ultimoPonto >= 0) {
      const ch = ultimaVirgula >= 0 ? "," : ".";
      const partes = s.split(ch);
      const ultima = partes[partes.length - 1];
      // Uma vírgula sozinha é sempre decimal (jeito brasileiro). Um ponto sozinho é decimal, menos quando
      // vem seguido de exatamente 3 dígitos ("1.234" = mil duzentos e trinta e quatro). Vários iguais = milhar.
      if (partes.length === 2 && (ch === "," || ultima.length !== 3)) { inteiro = partes[0]; fracao = ultima; }
      else { inteiro = partes.join(""); }
    } else {
      inteiro = s;
    }
    if (fracao.length > 2) fracao = fracao.slice(0, 2) + (Number(fracao[2]) >= 5 ? "+" : "");
    let arredonda = 0;
    if (fracao.endsWith("+")) { arredonda = 1; fracao = fracao.slice(0, -1); }
    if (!/^\d*$/.test(inteiro) || !/^\d*$/.test(fracao)) return null;
    const centavos = Number(inteiro || "0") * 100 + Number((fracao + "00").slice(0, 2)) + arredonda;
    if (!Number.isSafeInteger(centavos)) return null;
    return negativo ? -centavos : centavos;
  }

  // 123456 -> "R$ 1.234,56"; com sinal: "+R$ 1.234,56" / "−R$ 1.234,56"
  function formatar(centavos, opcoes) {
    const o = opcoes || {};
    const n = Math.round(Number(centavos) || 0);
    const abs = Math.abs(n);
    const reais = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    const texto = (o.semSimbolo ? "" : "R$ ") + reais + "," + String(abs % 100).padStart(2, "0");
    if (n < 0) return "−" + texto;
    if (o.sinal && n > 0) return "+" + texto;
    return texto;
  }

  // Valor para um campo de texto: 123456 -> "1.234,56"
  function paraCampo(centavos) {
    return formatar(Math.abs(centavos || 0), { semSimbolo: true });
  }

  const api = { lerValor, formatar, paraCampo };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.Dinheiro = api;
})(typeof window !== "undefined" ? window : globalThis);
