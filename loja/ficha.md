# Ficha da Chrome Web Store

Textos para copiar e colar no [painel do desenvolvedor](https://chrome.google.com/webstore/devconsole). As imagens estão em `imagens/`. O pacote é gerado com `python3 loja/empacotar.py`.

## Ordem dos passos

1. Mescle o pull request e ative o GitHub Pages (**Settings > Pages**, ramo `master`, pasta `/docs`). A loja precisa do endereço da política de privacidade.
2. Crie a conta de desenvolvedor. Há uma taxa única de registro, e a verificação em duas etapas da conta Google é obrigatória. Escolha bem o e-mail: ele não pode ser trocado depois.
3. Clique em **Novo item** e envie o ZIP.
4. Preencha as abas com os textos abaixo.
5. Envie para análise. Em **Distribuição**, “Não listado” deixa instalar só quem tem o link, o que ajuda no primeiro teste.
6. Quando a loja publicar, cole o endereço da extensão em `LINK_DA_LOJA`, no começo de `docs/site.js`.

## Aba “Página na loja”

**Descrição**

> O SEI Amargosa acrescenta ao SEI Bahia funções para quem trabalha com muitos processos e documentos. Elas aparecem nas próprias telas do SEI e as principais podem ser ligadas ou desligadas.
>
> TRABALHO EM LOTE
> • Assinar, dar ciência, baixar ou mudar o nível de acesso de vários documentos
> • Incluir documentos em bloco de assinatura e disponibilizar o bloco
> • Criar documentos a partir de um modelo e de uma planilha
> • Enviar um arquivo para vários processos
> • Duplicar um processo várias vezes
>
> FERRAMENTAS DE PDF
> • Tarjar CPF, e-mail e telefone
> • Juntar, dividir, comprimir, organizar e numerar páginas
> • Reconhecer o texto de digitalizações e conferir PDF/A
> • Os arquivos são processados no seu computador
>
> PROCESSOS E ÁRVORE
> • Quadro com os processos em colunas
> • Prazos, favoritos e agrupamento da lista
> • Busca de documentos na árvore por nome, tipo e unidade
>
> EDITOR
> • Citações, notas de rodapé, sumário, tabelas e imagens
> • Marcas de sigilo, revisão de texto e ditado
>
> Funciona nos endereços terminados em seibahia.ba.gov.br, no Chrome do computador.
>
> Extensão gratuita e de código aberto, baseada no SEI Pro, com licença AGPL-3.0. Não é um produto oficial do SEI, do Governo da Bahia nem da equipe do SEI Pro.

| Campo | Valor |
|---|---|
| Categoria | Fluxo de trabalho e planejamento (ou a mais próxima em Produtividade) |
| Idioma | Português (Brasil) |
| Ícone | `imagens/icone-128.png` |
| Capturas de tela | `imagens/tela-1` a `tela-5` |
| Bloco promocional pequeno | `imagens/bloco-pequeno-440x280.png` |
| Bloco de letreiro | `imagens/faixa-1400x560.png` |
| Página inicial | https://tarcinwth.github.io/sei-amargosa/ |
| Suporte | https://github.com/tarcinwth/sei-amargosa/issues |

O resumo curto vem do `manifest.json`.

## Aba “Privacidade”

**Finalidade única**

> Acrescentar às telas do SEI (Sistema Eletrônico de Informações) funções que ajudam a organizar processos e a criar, assinar e tratar documentos.

**Justificativa de `storage`**

> Guarda as configurações escolhidas pelo usuário, como as funções ligadas e os valores de preenchimento automático.

**Justificativa do acesso aos sites**

> A extensão só funciona nas páginas do SEI hospedadas em seibahia.ba.gov.br. Ela precisa ler e alterar essas páginas para mostrar os botões, a lista de processos, a árvore de documentos e as ferramentas do editor. Não acessa outros sites do usuário.

**Código remoto**

> Não. Todo o código executado está no pacote.

**Uso de dados**

As respostas são suas, porque é você quem as declara à loja. Pelo que o código faz, a sugestão é marcar:

| Tipo | Por quê |
|---|---|
| Conteúdo do site | O texto escolhido vai para o ChatGPT ou o Gemini quando o usuário usa a inteligência artificial. |
| Informações de identificação pessoal | Documentos e processos podem conter nome e CPF. |
| Informações de autenticação | As chaves de inteligência artificial cadastradas são guardadas pelo Chrome. |
| Local | O mapa dos favoritos pode usar a localização, com autorização do navegador. |

As três declarações finais (não vender dados, não usar fora da finalidade e não usar para crédito) estão de acordo com a política.

**Política de privacidade:** https://tarcinwth.github.io/sei-amargosa/privacidade.html

## Conferir antes de enviar

- **Autorização da Prefeitura.** O autor, no `manifest.json`, cita a SUFIN/SEAFI e a Prefeitura. A loja proíbe dizer que um produto é feito ou aprovado por uma organização sem que isso seja verdade. Sem autorização, troque o campo `author` pelo seu nome.
- **Ícones do Font Awesome Pro.** O pacote traz a versão paga desses ícones, herdada do SEI Pro. Verifique se há licença ou troque pela versão gratuita.
- **Teste no SEI real.** Os testes foram feitos em um SEI simulado.
