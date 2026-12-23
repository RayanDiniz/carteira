<p align="center">
  <img src="design/icones/carteira-1024.png" alt="Ícone da Carteira" width="128">
</p>

<h1 align="center">Carteira</h1>

<p align="center">
  Controle de gastos e finanças pessoais da <b>ZinidTech</b>: junte os extratos das suas contas e cartões num lugar só.<br>
  Funciona no navegador, no Android, no Linux e no Windows, sem internet, sem login no banco e sem coletar dados.
</p>

<p align="center">
  <a href="https://github.com/RayanDiniz/carteira/releases/download/teste-atual/Carteira-Android-teste.apk"><img src="https://img.shields.io/badge/Android-baixar%20APK-101114?style=flat-square&logo=android&logoColor=3DDC84" alt="Android"></a>
  <a href="https://github.com/RayanDiniz/carteira/releases/latest/download/Carteira-Windows-Instalador.exe"><img src="https://img.shields.io/badge/Windows-baixar-101114?style=flat-square&logo=windows&logoColor=white" alt="Windows"></a>
  <a href="https://github.com/RayanDiniz/carteira/releases/latest/download/Carteira-Linux.AppImage"><img src="https://img.shields.io/badge/Linux-baixar-101114?style=flat-square&logo=linux&logoColor=white" alt="Linux"></a>
</p>

<p align="center">
  <img src="play-store/captura-1-resumo.png" alt="Resumo do mês com saldo, gastos por categoria e orçamento" width="260">
  <img src="play-store/captura-2-extrato.png" alt="Extrato com busca e filtros" width="260">
</p>

## Baixar

A versão mais nova de cada plataforma fica em **[Releases → Latest](https://github.com/RayanDiniz/carteira/releases/latest)** depois da primeira versão oficial.

| Plataforma | Download |
|---|---|
| 🤖 Android | [APK de teste mais novo](https://github.com/RayanDiniz/carteira/releases/download/teste-atual/Carteira-Android-teste.apk) |
| 🪟 Windows | [Instalador](https://github.com/RayanDiniz/carteira/releases/latest/download/Carteira-Windows-Instalador.exe) · [Portátil, sem instalar](https://github.com/RayanDiniz/carteira/releases/latest/download/Carteira-Windows-Portatil.exe) |
| 🐧 Linux | [AppImage](https://github.com/RayanDiniz/carteira/releases/latest/download/Carteira-Linux.AppImage) · [.deb (Debian, Ubuntu, Mint)](https://github.com/RayanDiniz/carteira/releases/latest/download/Carteira-Linux.deb) |

O APK do Android é sempre o teste mais novo da `main` (atualizado a cada mudança, sem precisar lançar versão).
Os instaláveis de Windows e Linux saem na versão oficial mais nova; veja [docs/VERSOES.md](docs/VERSOES.md).

## Recursos

- **Contas e cartões:** conta corrente, poupança, cartão de crédito, dinheiro e investimento, cada um com seu saldo.
- **Extratos do banco:** abra o arquivo OFX (Money) ou a planilha CSV que o app ou o site do banco deixa baixar. O app confere
  as colunas, mostra uma prévia e **não repete** o que já entrou, mesmo que o extrato novo cubra dias do anterior.
- **Categorias automáticas:** mais de 100 palavras já configuradas (iFood, Mateus, Equatorial, Uber, Netflix, farmácias...).
  Trocou a categoria de um lançamento? O app oferece lembrar a palavra para as próximas vezes.
- **Resumo do mês:** saldo de todas as contas, quanto entrou, quanto saiu, gastos por categoria e os últimos 6 meses.
- **Orçamento:** limite de gasto por categoria, com aviso quando está perto ou passou.
- **Lançamentos à mão e transferências** entre as suas contas (pagar a fatura do cartão não conta como gasto duas vezes).
- **Busca e filtros** por texto, valor, conta e categoria.
- **Planilha CSV** de todos os lançamentos (Excel e Google Planilhas) e **backup** em arquivo, com senha se quiser.
- Sem internet, sem conta, sem anúncios e sem conexão com o banco ([política de privacidade](web/politica-de-privacidade.html)).

Puxar o saldo direto dos bancos (Open Finance) exige autorização do Banco Central, então fica de fora: o app lê os arquivos de extrato.

## Estrutura

```
web/            o app em HTML, CSS e JavaScript: o site e a base de todas as plataformas
android/        app Android (Capacitor), com o plugin que salva backup e planilha em Download
desktop/        apps de desktop (Electron): electron/ comum, linux/ e windows/ com os recursos de cada um
play-store/     textos e imagens da página da Play Store
design/icones/  ícone da Carteira e o gerador de todos os tamanhos
tests/          testes das regras (npm test) e o teste de tela no Electron
docs/           documentação
```

Detalhes em [docs/ESTRUTURA.md](docs/ESTRUTURA.md).

## Desenvolvimento

Precisa do Node 24. O Android pede também o JDK 21 e o Android SDK.

```bash
npm install
npm test                 # testes de valores, extratos, regras e backup
npm run test:tela        # usa o app no Electron e confere tudo (no Linux sem tela: xvfb-run -a npm run test:tela)
npm run desktop          # abre o app de desktop
npm run desktop:linux    # gera AppImage e .deb em dist/
npm run desktop:windows  # gera o instalador e o portátil em dist/
npm run android:apk      # gera o APK de debug
```

## Documentação

- [Estrutura e decisões](docs/ESTRUTURA.md)
- [Análise de segurança](docs/SEGURANCA.md)
- [Versões oficiais e downloads](docs/VERSOES.md)
- [Publicar na Play Store](docs/PLAY-STORE.md)
- [Ícone e estilo](design/icones/ESTILO.md)

## Ajude o projeto

Para apoiar o trabalho, você pode enviar um Pix pelo link https://livepix.gg/rayandiniz
