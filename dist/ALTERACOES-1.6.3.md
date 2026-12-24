# SEI Pro Amargosa 1.6.3

## Produtividade

- Duplicação: a quantidade representa **novas cópias**, sem contar o original.
- Captura do clique e do envio antes dos handlers nativos para evitar que a página navegue durante o lote.
- Fila sequencial, formulário renovado por cópia e manutenção das escolhas do formulário original.
- Respostas do servidor lidas em um documento inerte. Scripts e redirecionamentos não são executados na página aberta.
- Confirmação por novo ID, diferente do original e dos resultados anteriores, seguida de consulta ao novo processo.
- Interrupção na primeira resposta não confirmada. Nenhum POST de criação é repetido automaticamente.
- Cancelamento aguarda a operação em andamento. Resultados ficam na sessão e podem ser copiados ou reabertos.
- Árvore: busca sem distinção de acentos, filtros de tipo, atalhos para abrir/copiar e atualização após carregar pastas.
- Busca e numeração se referem aos **documentos já carregados**, inclusive em pastas que foram fechadas depois de carregar. Não representam um total presumido do processo.
- As pastas e os menus nativos não são reconstruídos pelo painel de busca.
- Falhas na consulta de informações agora têm aviso e botão de nova tentativa.
- Verificação das dependências no contexto da página, proteção contra JSON inválido e validação das configurações importadas.
- IA, Kanban e demais recursos incompletos ficam fora desta implementação.

## Arquivos e recuperação

Arquivos anteriores preservados em `backup-produtividade-1.6.2` (o nome do arquivo substitui `/` por `_`).
Os módulos novos são `js/amg-productivity.js` e `js/amg-runtime-ready.js`.

## Verificação

Testes em Chrome headless, com todas as requisições interceptadas para páginas fictícias em `sei.test`.
Não foram criados processos reais. Testes não usam o perfil nem a sessão do usuário.

Com Node, Playwright e Chrome disponíveis:

```powershell
node --test tests/productivity.test.cjs
```

Se Playwright estiver fora do caminho de resolução do Node, definir `AMG_PLAYWRIGHT_MODULE` com o caminho do pacote.

Casos: cinco cópias, tokens renovados, preservação de escolhas, captura de handlers nativos, iframe,
clique repetido, cancelamento, quantidade inválida, envio por Enter, sessão expirada, erro de rede,
resposta ambígua, processo original/repetido, acesso negado, configuração inválida, dependência ausente,
busca com acentos, filtros, atualização incremental, numeração e manifesto.

## Validação no SEI de Amargosa

Recarregar a extensão em `chrome://extensions` e a página do SEI.
Validar primeiro um lote pequeno, conferindo o conteúdo e os números gerados.
Se aparecer **precisa de conferência**, conferir a criação no SEI antes de repetir: uma falha de rede ou
uma resposta não reconhecida pode acontecer depois da criação efetiva.
As respostas e o HTML da instalação autenticada ainda precisam dessa validação real.
