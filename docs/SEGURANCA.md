# Segurança

Revisão feita em 21/12/2026, na criação do app. A Carteira guarda dados financeiros pessoais (contas, extratos, quanto entra e sai),
então cada ponto abaixo foi pensado para que esses dados não saiam do aparelho sem a pessoa querer.

| Ponto | Proteção |
|---|---|
| Internet | Nenhuma. A CSP da página tem `connect-src 'none'`: o app não consegue mandar nada para a rede. Sem anúncios, análise de uso ou servidor. |
| Banco | O app não entra na conta do banco e nunca pede senha de banco. Ele só lê o arquivo de extrato que a pessoa escolhe. |
| Arquivos de extrato | OFX e CSV são lidos como texto e cada valor é conferido (data real, valor em reais). Nada do arquivo vira HTML: descrições aparecem como texto. Limite de 15 MB. |
| Planilha exportada | Células que começam com `=`, `+`, `-` ou `@` (e não são números) ganham um apóstrofo, para uma descrição de extrato não virar fórmula no Excel. |
| Backup com senha | Arquivo `.json` cifrado com AES-256-GCM; a chave sai da senha com PBKDF2-SHA256, 600 mil rodadas (recomendação da OWASP) e sal aleatório. O AES-GCM recusa um arquivo alterado. Sem senha, o arquivo fica legível, e o app avisa isso antes de salvar. |
| Restaurar backup | O arquivo passa por `limparEstado`: só entra o que tem o formato certo (ids simples, datas reais, valores inteiros), e o resto é descartado. |
| Backup automático do Android | Desligado (`allowBackup="false"` e `regras_backup.xml` excluem tudo da nuvem e da transferência entre aparelhos). |
| Permissões no Android | Só armazenamento até o Android 9 (`maxSdkVersion="28"`), para salvar backup e planilha em Download. Sem câmera, microfone, localização ou contatos. |
| Permissões no desktop | O Electron nega todas as permissões. Abrir extrato e salvar arquivo usam a janela de arquivos do sistema. |
| Plugin nativo de salvar (Android) | Aceita só texto, com nome `letras-números.json` ou `.csv` de até 80 caracteres e até 20 MB. Grava só em `Download/Carteira ZinidTech` e não lê nada do aparelho. |
| Electron | `contextIsolation`, `sandbox`, sem Node na página, sem navegar para outros sites, sem menu. |
| Chave de assinatura do Android | Nunca fica no repositório: os workflows usam secrets do GitHub (veja `PLAY-STORE.md`). |

## Limites conhecidos

- Os dados ficam sem cifra no armazenamento do app. No Android, outros apps não conseguem ler, mas quem tem o celular desbloqueado abre o app.
  Um PIN de acesso fica como possível melhoria.
- No site (navegador), os dados ficam no `localStorage` daquele navegador, naquele endereço.

## Não testado ainda

- Aparelho Android de verdade: escolher arquivo OFX/CSV pelo seletor do Android e salvar backup e planilha em Download.
- Extratos reais de cada banco. Os testes usam arquivos no formato dos bancos (Nubank, extrato com crédito e débito, fatura de cartão),
  mas cada banco tem suas manias; o passo de conferir as colunas existe para isso.
