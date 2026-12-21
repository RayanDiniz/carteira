# Página da Play Store: Carteira

**Nome do app** (até 30 caracteres): Carteira ZinidTech

**Descrição curta** (até 80 caracteres):
Junte os extratos das suas contas e controle seus gastos, sem internet.

**Descrição completa** (até 4.000 caracteres):

Veja todo o seu dinheiro num lugar só. A Carteira junta os extratos das suas contas e cartões e mostra quanto entrou, quanto saiu e para onde foi.

• Cadastre suas contas: conta corrente, poupança, cartão de crédito, dinheiro e investimentos.
• Abra o extrato que o banco deixa baixar, em OFX ou planilha CSV. O app mostra uma prévia e não repete o que já entrou.
• Os gastos ganham categoria sozinhos: mercado, alimentação, transporte, contas da casa, assinaturas e muito mais. Trocou uma categoria? O app aprende a palavra.
• Resumo do mês com saldo de todas as contas, gastos por categoria e os últimos 6 meses.
• Orçamento por categoria, com aviso quando está perto do limite.
• Lance gastos à mão e transferências entre suas contas, como o pagamento da fatura do cartão.
• Busque por descrição, valor, conta ou categoria.
• Exporte tudo em planilha para o Excel ou o Google Planilhas, e faça backup em arquivo, com senha se quiser.
• Funciona sem internet e sem login no banco. Sem anúncios, sem cadastro e sem coletar nenhum dado. Tudo fica só no seu celular.

A Carteira faz parte do pacote de apps simples da ZinidTech: apps leves, bonitos e sem distrações.

**Categoria:** Finanças
**Tags sugeridas:** controle de gastos, finanças pessoais, orçamento

## Imagens (nesta pasta)

| Arquivo | Onde usar | Tamanho |
|---|---|---|
| `icone-512.png` | Ícone do app | 512 x 512 |
| `destaque-1024x500.png` | Imagem de destaque | 1024 x 500 |
| `captura-1-resumo.png` | Capturas de tela do celular (resumo do mês) | 1080 x 2160 |
| `captura-2-extrato.png` | Capturas de tela do celular (extrato com busca) | 1080 x 2160 |
| `captura-3-importar.png` | Capturas de tela do celular (importar extrato) | 1080 x 2160 |

O ícone e o destaque são gerados por `npm run loja:imagens`. As capturas saem do teste de tela com dados de exemplo:
`CAPTURAS=play-store xvfb-run -a npm run test:tela` (depois apague os arquivos que começam com `_`).

**Política de privacidade:** arquivo `web/politica-de-privacidade.html`. A Play Store pede um endereço público, então a pasta `web/` precisa
de um site antes de publicar (veja `docs/PLAY-STORE.md`).

**Segurança dos dados:** o app não coleta nem compartilha dados e não pede nenhuma permissão especial.
