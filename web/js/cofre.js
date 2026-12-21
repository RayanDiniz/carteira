// Backup com senha: o arquivo .json sai cifrado com AES-256-GCM (WebCrypto), e a chave vem da senha
// com PBKDF2-SHA256 (600 mil rodadas) e um sal aleatório. Sem a senha, ninguém lê o arquivo, nem a ZinidTech.
// Mesmo esquema do backup do Autenticador. Usado pelo app (window.Cofre) e pelos testes (require).
(function (raiz) {
  "use strict";

  const ITERACOES = 600000; // recomendação da OWASP para PBKDF2-SHA256
  const FORMATO = "zinidtech-carteira-backup";
  const sutil = () => (raiz.crypto || globalThis.crypto).subtle;
  const aleatorio = (n) => (raiz.crypto || globalThis.crypto).getRandomValues(new Uint8Array(n));
  const texto = new TextEncoder();
  const deTexto = new TextDecoder();

  function paraBase64(bytes) {
    let s = "";
    const b = new Uint8Array(bytes);
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function deBase64(b64) {
    const s = atob(String(b64 || ""));
    const b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }

  async function derivarChave(senha, sal, iteracoes) {
    const base = await sutil().importKey("raw", texto.encode(String(senha).normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
    return sutil().deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: iteracoes },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  // dados: o estado da Carteira. Devolve o objeto que vai para o arquivo.
  async function criarBackup(dados, senha, agora) {
    const sal = aleatorio(16);
    const iv = aleatorio(12);
    const chave = await derivarChave(senha, sal, ITERACOES);
    const cifrado = await sutil().encrypt({ name: "AES-GCM", iv, additionalData: texto.encode(FORMATO) }, chave, texto.encode(JSON.stringify(dados)));
    return {
      formato: FORMATO,
      versao: 1,
      criado: new Date(agora || Date.now()).toISOString(),
      kdf: { nome: "PBKDF2-SHA256", iteracoes: ITERACOES, sal: paraBase64(sal) },
      cifra: "AES-256-GCM",
      iv: paraBase64(iv),
      dados: paraBase64(cifrado),
    };
  }

  function ehBackupCifrado(obj) {
    return !!obj && typeof obj === "object" && obj.formato === FORMATO;
  }

  // Devolve os dados. Lança Error("senha") se a senha estiver errada e Error("formato") se o arquivo não servir.
  async function abrirBackup(obj, senha) {
    if (!ehBackupCifrado(obj) || obj.versao !== 1 || !obj.kdf || obj.kdf.nome !== "PBKDF2-SHA256") throw new Error("formato");
    const iteracoes = Number(obj.kdf.iteracoes);
    if (!Number.isInteger(iteracoes) || iteracoes < 100000 || iteracoes > 10000000) throw new Error("formato");
    const chave = await derivarChave(senha, deBase64(obj.kdf.sal), iteracoes);
    let claro;
    try {
      claro = await sutil().decrypt({ name: "AES-GCM", iv: deBase64(obj.iv), additionalData: texto.encode(FORMATO) }, chave, deBase64(obj.dados));
    } catch (e) {
      throw new Error("senha");
    }
    return JSON.parse(deTexto.decode(claro));
  }

  const api = { ITERACOES, FORMATO, criarBackup, ehBackupCifrado, abrirBackup };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.Cofre = api;
})(typeof window !== "undefined" ? window : globalThis);
