# Estrutura do repositório

A Carteira é um app web feito com HTML, CSS e JavaScript puro. Esse mesmo código vira o site, o app Android e os apps de desktop.
Cada plataforma tem a sua pasta, e o que é comum fica em `web/`. É o mesmo modelo da Calculadora, do Autenticador e dos outros apps simples da ZinidTech.

```
controle-financeiro/
├── web/                         Base de tudo: o site e o conteúdo dos apps
│   ├── index.html               abas Resumo, Extrato e Contas; folhas de lançamento, conta, importação, regras, orçamento e opções
│   ├── css/zt-apps.css          padrão visual dos apps ZinidTech (cores, fonte, componentes)
│   ├── css/style.css            o que é só da Carteira
│   ├── js/zt-comum.js           funções comuns dos apps (avisos com desfazer, ícones, importar arquivo)
│   ├── js/dinheiro.js           lê e escreve valores em reais, sempre em centavos (sem tela, testado)
│   ├── js/extratos.js           lê OFX 1.x e 2.x e CSV, adivinha colunas, datas e separador (sem tela, testado)
│   ├── js/carteira.js           contas, categorias automáticas, importação sem repetir, saldos, resumo, orçamento, busca, planilha (sem tela, testado)
│   ├── js/cofre.js              backup com senha: PBKDF2 + AES-256-GCM (sem tela, testado)
│   ├── js/app.js                telas e formulários
│   ├── fontes/                  fonte Inter (vai junto, funciona sem internet) e a licença dela
│   ├── icone.svg                ícone da aba do navegador
│   └── politica-de-privacidade.html
├── android/                     App Android (projeto nativo do Capacitor)
│   └── app/src/main/java/com/rayandiniz/carteira/
│       ├── MainActivity.java    registra o plugin abaixo
│       └── ArquivoPlugin.java   salva backup (.json) e planilha (.csv) em Download/Carteira ZinidTech (MediaStore)
├── desktop/                     Apps de desktop (Electron)
│   ├── electron/main.cjs        janela do app, comum a Linux e Windows (nenhuma permissão liberada)
│   ├── linux/icon.png           recurso só do Linux (AppImage e .deb)
│   └── windows/icon.ico         recurso só do Windows (instalador e portátil)
├── play-store/                  Textos, ícone, destaque e capturas da página da Play Store
├── design/icones/               Ícone da Carteira e o script que gera todos os tamanhos
├── tests/                       *.test.cjs (npm test) e tela.e2e.cjs (npm run test:tela, no Electron)
├── docs/                        Esta documentação
├── .github/workflows/           Builds, APK de teste, AAB da loja e versões oficiais
├── capacitor.config.json        Configuração do app Android (lê a pasta web/)
├── netlify.toml                 Para quando um site da Netlify publicar a pasta web/ (hoje não há site ligado)
└── package.json                 Comandos (npm run ...) e configuração do empacotamento do desktop
```

## Como cada plataforma usa a pasta web/

| Plataforma | Como funciona | Comando |
|---|---|---|
| Site | Qualquer hospedagem estática que publique `web/` (ainda sem site escolhido) | |
| Android | O Capacitor copia `web/` para dentro do app | `npm run android:sync` e `npm run android:apk` |
| Linux | O Electron abre `web/index.html` numa janela | `npm run desktop` e `npm run desktop:linux` |
| Windows | O mesmo app do Electron, empacotado para Windows | `npm run desktop:windows` |

## Como o app funciona

- **Contas:** cada conta tem nome, banco, tipo e o saldo de antes do primeiro lançamento. O saldo de hoje é esse valor somado aos lançamentos.
  Cartão de crédito usa saldo negativo para a fatura em aberto.
- **Importar extrato:** escolhe a conta (ou cria uma na hora) e o arquivo.
  - **OFX:** lê data, valor, descrição e o código único de cada lançamento (FITID). Lê também o saldo do extrato e oferece ajustar o saldo da conta
    para bater com o banco. Arquivos em Windows-1252 (comuns nos bancos brasileiros) viram texto certo.
  - **CSV:** acha o separador (`;`, `,`, tab ou `|`), pula as linhas antes do cabeçalho e adivinha as colunas de data, descrição, valor ou
    entrada e saída. A pessoa confere e troca as colunas, o formato da data e o sinal (fatura de cartão costuma vir com compras positivas).
    Linhas sem valor e linhas de saldo ficam de fora.
  - **Sem repetir:** com código do banco, ele decide. Sem código, a chave é conta + data + valor + descrição, e o app conta quantas vezes cada uma
    aparece: duas compras iguais no mesmo dia entram as duas, e um extrato que cobre o anterior só traz o que é novo. Um lançamento feito à mão
    não é duplicado quando o OFX do mesmo dia chega.
  - PDF e Excel (.xlsx) ainda não são lidos: o app pede para escolher OFX ou CSV no banco.
- **Categorias:** 16 iniciais (12 de gasto, 3 de entrada e "Entre minhas contas"). Regras por palavra inteira, sem acento: a palavra mais
  longa que aparece ganha ("mercado livre" ganha de "mercado"). Regra de gasto não vale para entrada. Trocar a categoria de um lançamento
  oferece criar a regra com a palavra sugerida; lançamentos escolhidos à mão não são trocados pelas regras.
- **Entre minhas contas:** transferências, pagamento de fatura, aplicação e resgate não contam como gasto nem como entrada.
  Um estorno (valor positivo numa categoria de gasto) abate o gasto daquela categoria.
- **Resumo:** saldo de todas as contas, entrou, saiu e sobrou no mês, gastos por categoria (toque para ver no extrato), orçamento e 6 meses.
- **Extrato:** agrupado por dia; a busca procura em todos os meses, também pelo nome da categoria e pelo valor.
- **Apagar:** lançamento, conta, regra, categoria, importação inteira, restauração e "apagar tudo" sempre podem ser desfeitos pelo aviso.
- **Planilha:** CSV com `;` e vírgula decimal, que abre certo no Excel e no Google Planilhas em português.
- **Backup:** arquivo `.json` com todos os dados. Com senha (mínimo 8 caracteres), vai cifrado. Restaurar troca os dados do aparelho pelos do arquivo.

## Onde os dados ficam

| Chave | O que guarda |
|---|---|
| `localStorage` `zt-carteira` | contas, lançamentos, categorias, regras e orçamento (valores em centavos, datas `AAAA-MM-DD`) |

## Decisões

- **Arquivo de extrato em vez de Open Finance.** Puxar dados direto dos bancos exige ser instituição autorizada pelo Banco Central ou contratar
  um agregador pago, com login da pessoa no banco. Ler o OFX/CSV que o próprio banco gera mantém o app offline e sem risco de senha.
- **Centavos inteiros.** Toda conta é feita em centavos, então R$ 0,10 + R$ 0,20 dá R$ 0,30 certinho.
- **Sem cifra no aparelho.** Os dados ficam no armazenamento do app, isolado dos outros apps no Android e fora do backup automático do Google.
  Quem quiser levar os dados usa o backup com senha. Um PIN de acesso, como o do Autenticador, fica como possível melhoria.
- **Regras e telas separadas.** `dinheiro.js`, `extratos.js`, `carteira.js` e `cofre.js` não mexem na página, por isso dá para testar no Node.
- **Scripts clássicos, sem módulos.** Os apps abrem a página como arquivo local, e módulos JavaScript não carregam assim em todos os ambientes.
- **Padrão visual dentro do app.** `zt-apps.css`, `zt-comum.js` e a fonte são cópias do padrão comum dos apps ZinidTech.
- **Nomes fixos nos instaláveis.** Cada versão oficial usa os mesmos nomes de arquivo (`Carteira-...`), então o link de
  "baixar a última versão" no README nunca muda.

## Antes deste app

Este repositório guardava o painel de viabilidade da Elo Fiber (`viabilidade-elo-fiber`, React com uma API em Node e BigQuery). Ele continua na `main`
até o merge desta mudança, o histórico de commits antigos continua aqui no Git, e há uma cópia igual na pasta `viabilidade-elofiber-frontend/`
do repositório `elo-internet`.

Veja também `SEGURANCA.md`, `VERSOES.md` e `PLAY-STORE.md`.
