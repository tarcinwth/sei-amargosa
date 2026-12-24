<div align="center">

<img src="dist/icons/sei-amargosa-128.png" alt="Logo do SEI Amargosa" width="96" />

# SEI Amargosa

**Extensão Chrome para o Sistema Eletrônico de Informações — Prefeitura Municipal de Amargosa, BA**

[![Versão](https://img.shields.io/badge/versão-1.9.0-0f1f3d?style=for-the-badge&logo=googlechrome&logoColor=f59e0b)](https://github.com/tarcinwth/sei-amargosa)
[![Chrome Extension](https://img.shields.io/badge/Chrome-Manifest%20V3-f59e0b?style=for-the-badge&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/)
[![Licença](https://img.shields.io/badge/licença-AGPL--3.0-22c55e?style=for-the-badge)](LICENSE.txt)
[![Governo](https://img.shields.io/badge/Prefeitura-Amargosa%20·%20BA-0f1f3d?style=for-the-badge&logo=gov.br&logoColor=f59e0b)](https://amargosa.ba.gov.br)
[![Fork](https://img.shields.io/badge/fork%20de-SEI%20Pro%20Lab-6366f1?style=for-the-badge)](https://sei-pro.github.io/sei-pro)

*Fork personalizado do [SEI Pro Lab](https://sei-pro.github.io/sei-pro), desenvolvido exclusivamente para a Prefeitura Municipal de Amargosa, Bahia — com visual alinhado ao SEI, melhorias de desempenho e funcionalidades customizadas para o fluxo de trabalho municipal.*

</div>

---

## 📋 Índice

- [Sobre o Projeto](#-sobre-o-projeto)
- [Capturas de Tela](#-capturas-de-tela)
- [Funcionalidades](#-funcionalidades)
- [Melhorias Técnicas](#-melhorias-técnicas)
- [Visual](#-visual-alinhado-ao-sei)
- [Instalação](#-instalação)
- [Estrutura de Arquivos](#-estrutura-de-arquivos)
- [Compatibilidade](#-compatibilidade)
- [Créditos e Atribuição](#-créditos-e-atribuição)
- [Licença](#-licença)

---

## 🏛️ Sobre o Projeto

O **SEI Amargosa** é uma extensão para o Google Chrome que aprimora a experiência de uso do **SEI — Sistema Eletrônico de Informações** no âmbito da Prefeitura Municipal de Amargosa, Bahia (`amargosa.seibahia.ba.gov.br`).

Desenvolvida como um fork personalizado do [SEI Pro Lab](https://sei-pro.github.io/sei-pro), a extensão segue o **visual padrão do SEI**, corrige falhas de renderização, adiciona funcionalidades avançadas de upload em lote.

> **Escopo:** a versão da Chrome Web Store funciona nos endereços `*.seibahia.ba.gov.br`, o que inclui o SEI de Amargosa. A pasta `dist/`, usada na instalação manual, aceita qualquer SEI em `.br` ou `.org`.

**Site:** `docs/` tem a página da extensão, com ajuda, novidades e política de privacidade. Para publicar, ative o GitHub Pages em *Settings > Pages*, com a pasta `/docs` do ramo `master`.

**Chrome Web Store:** `loja/` tem os textos, as imagens e o `empacotar.py`, que gera o ZIP para envio.

---

## 📸 Capturas de Tela

<div align="center">

| Painel de Processos | Upload em Lote | Árvore de Documentos |
|:---:|:---:|:---:|
| ![Painel de Processos](.github/screenshots/painel-processos.png) | ![Upload em Lote](.github/screenshots/upload-lote.png) | ![Árvore de Documentos](.github/screenshots/arvore-documentos.png) |
| *Sidebar com informações instantâneas* | *Upload simultâneo para múltiplos processos* | *Sidebar com painéis contextuais* |

| Lista de Processos | Página de Configurações |
|:---:|:---:|
| ![Lista de Processos](.github/screenshots/lista-processos.png) | ![Configurações](.github/screenshots/configuracoes.png) |
| *Lista de processos* | *Página de configurações* |

> 📌 *As capturas de tela serão adicionadas em breve. Contribuições são bem-vindas!*

</div>

---

## ✨ Funcionalidades

### Visão Geral

| # | Funcionalidade | Descrição | Status |
|---|---|---|:---:|
| 1 | 🗂️ **Painel de Informações** | Sidebar com dados instantâneos do processo (número, tipo, nível de acesso, requerente, remetente, etc.) carregados sem atraso junto à árvore de documentos | ✅ |
| 2 | 📤 **Upload em Lote** | Selecione múltiplos processos e envie um arquivo para todos de uma vez, com suporte a processos Restritos e Sigilosos | ✅ |
| 3 | ⚡ **Lista de Processos Otimizada** | Renderização estável da coluna de especificação, sem flickering | ✅ |
| 4 | 🎨 **Visual alinhado ao SEI** | Mesmas cores, fontes, botões e tabelas do SEI, inclusive no tema escuro | ✅ |
| 5 | 🌳 **Árvore de Documentos** | Árvore aprimorada com badge inline do processo e painéis laterais contextuais | ✅ |
| 6 | ⚙️ **Configurações Redesenhadas** | Página de configurações com a aparência das telas do SEI | ✅ |
| 7 | ✍️ **Assinatura do Autor** | Assinatura institucional exibida na sidebar: *SEI PRO ■ Amargosa – BA \| Tarcio Rodrigues · SUFIN / SEAFI* | ✅ |
| 8 | 📋 **Duplicação em Lote** | Duplicação múltipla de processos com controle de quantidade total (processo mãe + cópias), progresso em tempo real e links diretos | ✅ |

---

### 🗂️ Painel de Informações do Processo

A sidebar de informações do processo é carregada **em paralelo** à renderização da árvore de documentos, eliminando o delay presente no SEI padrão. Exibe de forma organizada:

- 📌 Número e tipo do processo
- 🔒 Nível de acesso (Público, Restrito ou Sigiloso)
- 👤 Requerente e remetente
- 📅 Datas de autuação e movimentação
- 🏢 Unidades e interessados

---

### 📤 Upload em Lote

O módulo de **Upload em Lote** permite que o servidor selecione múltiplos processos na lista e envie um único arquivo para todos simultaneamente.

**Destaques:**

- ✅ Suporte completo a processos **Restritos** e **Sigilosos**
- ✅ Herança automática do nível de acesso e hipótese legal (ex: LGPD) diretamente da descrição do processo
- ✅ Mapeamento semântico da hipótese legal a partir dos metadados do processo
- ✅ Interface de progresso com feedback em tempo real

---

### 📄 Ferramentas de PDF

Botão **Ferramentas de PDF** na barra do Controle de Processos e na barra de ações do processo. São nove ferramentas: tarjar, juntar, dividir, comprimir, organizar páginas, converter imagem em PDF, numerar, reconhecer texto (OCR) e conferir PDF/A. O processamento é feito no próprio computador. Com um processo aberto, dá para trazer PDFs dele e enviar o resultado de volta. Para desligar: configurações, **Arquivos PDF**.

O código veio do [SEI Pro](https://github.com/SEI-Pro/sei-pro) 3.9.8 (AGPL-3.0) e fica em `ferramentas-pdf/`. Para gerar os arquivos de `dist/`: `cd ferramentas-pdf && npm install && npm run build`.

### 📚 Trabalhar em lote

Na barra de ações do processo:

- **Ações em lote:** aplica uma ou mais ações a vários documentos, com prévia antes de executar. Inclui em bloco de assinatura (novo ou existente) e, se marcado, já disponibiliza o bloco no fim. Troca o tipo de vários documentos externos de uma vez. O SEI não permite trocar o tipo de documento interno.
- **Documentos em lote:** cria documentos a partir de um modelo e de uma planilha.
- **Comparar documentos:** mostra as diferenças entre dois documentos.

Cada botão tem uma opção para desligar nas configurações.

O código veio do [SEI Pro](https://github.com/SEI-Pro/sei-pro) 3.9.8 (AGPL-3.0) e fica em `acoes-lote/`, `documentos-lote/`, `comparador-documentos/`, `processos-lote/`, `sei-nucleo/` e `sei-comum/`. Para testar e gerar os arquivos de `dist/`, na raiz: `npm install && npm run verificar && npm run build`.

### 🌳 Árvore de Documentos

A árvore de documentos aprimorada conta com painéis laterais contextuais para:

| Painel | Conteúdo |
|---|---|
| 🔍 **Consultar Andamento** | Histórico de tramitações com header marinho destacado |
| 📋 **Dados do Processo** | Metadados completos e estruturados |
| 👥 **Atribuição** | Responsáveis e unidades envolvidas |
| 📊 **Atividades** | Log de ações realizadas no processo |
| 📝 **Anotações** | Notas e observações registradas |
| 🔗 **Processos Relacionados** | Vínculos com outros processos |

A lupa ao lado do número do processo busca documentos por nome, número ou tipo e filtra a árvore pela unidade que os gerou. Ao passar o mouse no ícone de ciência, aparece quem deu ciência, a unidade e a data.

---

## 🔧 Melhorias Técnicas

Esta versão inclui correções e refatorações importantes em relação ao fork original:

| Problema | Solução Implementada |
|---|---|
| 🔄 **Flickering na lista de processos** | `viewEspecifacaoProcesso` agora é idempotente — verifica elementos existentes antes de reinserir, eliminando a oscilação visual |
| ♻️ **Loop destrutivo na tabela** | Removido o loop recursivo de destruição de tabela em `tableHomeDestroy`, prevenindo race conditions |
| 🔒 **Upload em processos restritos/sigilosos** | Auto-detecção do nível de acesso com mapeamento semântico da hipótese legal a partir da descrição do processo |
| 🛑 **Erros no console** | Supressão de erros de `arvore_visualizar.js` via injeção de iframe dummy |
| 🖼️ **Ícone PDF com 404** | Caminho do ícone PDF corrigido no manifesto e nas referências CSS |
| 🎨 **CSS Variables** | Sistema de design tokens `--amg-*` para consistência visual e manutenibilidade |

---

## 🎨 Visual alinhado ao SEI

A extensão usa as cores do próprio SEI (variáveis `--infra-esquema-*`). Quando a tela não as define, valem as do esquema azul celeste, usado em Amargosa. Os tokens ficam no início de `dist/css/sei-pro.css`, com valores próprios para o tema escuro.

| Token | Valor | Uso |
|---|---|---|
| `--seipro-azul` | `#155f9b` | Títulos de janelas, cabeçalhos, botão principal, ícones |
| `--seipro-azul-claro` | `#0494c7` | Botões ao passar o mouse, itens marcados |
| `--seipro-fundo-suave` | `#f4f4f4` | Fundo de painéis |
| `--seipro-texto` | `#212529` | Texto |

As tabelas, fontes e telas nativas do SEI não são redesenhadas pela extensão. A exceção é a árvore de documentos, que mantém o visual próprio em `dist/css/sei-pro-arvore.css`.

---

## 🚀 Instalação

> **Requisito:** Google Chrome (versão 88 ou superior, com suporte a Manifest V3)

### Passo a passo

**1. Clone o repositório**
```bash
git clone https://github.com/tarcinwth/sei-amargosa.git
cd sei-amargosa
```

**2. Abra as extensões do Chrome**

Acesse `chrome://extensions` na barra de endereço.

**3. Ative o Modo do Desenvolvedor**

No canto superior direito, ative a chave **"Modo do desenvolvedor"**.

**4. Carregue a extensão sem compactação**

Clique em **"Carregar sem compactação"** e selecione a pasta `dist/` do repositório clonado.

**5. Acesse o SEI de Amargosa**

Navegue até [`https://amargosa.seibahia.ba.gov.br/sei/`](https://amargosa.seibahia.ba.gov.br/sei/) e faça login normalmente. A extensão será ativada automaticamente.

---

> 💡 **Dica:** Fixe a extensão na barra de ferramentas do Chrome clicando no ícone de quebra-cabeça 🧩 e fixando **SEI Amargosa** para acesso rápido às configurações.

---

## 📁 Estrutura de Arquivos

```
sei-amargosa/
│
├── 📄 README.md
├── 📄 LICENSE.txt
├── docs/                             # Site da extensão
├── loja/                             # Material e pacote da Chrome Web Store
│
└── dist/                              # Pasta da extensão (carregue esta pasta no Chrome)
    │
    ├── 📄 manifest.json               # Manifesto da extensão (Manifest V3)
    │
    ├── html/
    │   ├── 📄 options.html            # Página de configurações
    │   ├── 📄 options.js              # Lógica da página de configurações
    │   └── 📄 page.css                # Estilos da página de configurações
    │
    ├── css/
    │   └── 📄 sei-pro.css             # Stylesheet principal (tokens, componentes, overrides)
    │
    ├── js/
    │   ├── 📄 sei-pro.js              # Lógica principal (home, lista de processos)
    │   ├── 📄 sei-pro-arvore.js       # Lógica da árvore de documentos e painéis laterais
    │   ├── 📄 sei-functions-pro.js    # Funções utilitárias compartilhadas
    │   └── 📄 ...                     # Demais módulos da extensão
    │
    └── icons/                         # Ícones da extensão (16, 32, 48, 128px)
        ├── 🖼️ icon16.png
        ├── 🖼️ icon32.png
        ├── 🖼️ icon48.png
        └── 🖼️ sei-amargosa-128.png
```

---

## 🌐 Compatibilidade

| Ambiente | Status |
|---|:---:|
| Google Chrome 88+ | ✅ Suportado |
| Microsoft Edge (Chromium) | ⚠️ Não testado |
| Firefox | ❌ Não compatível (Manifest V3 Chrome-specific) |
| `amargosa.seibahia.ba.gov.br` | ✅ Domínio alvo |
| Outros ambientes SEI | ❌ Fora do escopo |

---

## 👥 Créditos e Atribuição

<table>
  <tr>
    <td align="center" width="50%">
      <strong>🔧 Desenvolvedor desta fork</strong><br><br>
      <strong>Tarcio Rodrigues</strong><br>
      SUFIN / SEAFI<br>
      Prefeitura Municipal de Amargosa, Bahia<br><br>
      <a href="https://github.com/tarcinwth">@tarcinwth</a>
    </td>
    <td align="center" width="50%">
      <strong>🧪 Projeto Original</strong><br><br>
      <strong>SEI Pro Lab</strong><br>
      Comunidade de desenvolvedores do SEI<br>
      Extensão open-source para o SEI Gov BR<br><br>
      <a href="https://sei-pro.github.io/sei-pro">sei-pro.github.io/sei-pro</a>
    </td>
  </tr>
</table>

---

### Assinatura Institucional

> *SEI PRO ■ Amargosa – BA | Tarcio Rodrigues · SUFIN / SEAFI*

Esta extensão é um produto interno da **Superintendência de Finanças (SUFIN)** da **Secretaria de Administração e Finanças (SEAFI)** da Prefeitura Municipal de Amargosa, desenvolvido para otimizar os fluxos de trabalho dos servidores municipais no SEI.

---

## 📜 Licença

[AGPL-3.0](LICENSE.txt), a mesma do [SEI Pro](https://github.com/SEI-Pro/sei-pro), de onde veio o código. Quem distribuir uma versão modificada precisa manter esta licença e oferecer o código-fonte.

Os ícones são do [Font Awesome Free](https://fontawesome.com/license/free) e do [Phosphor Icons](https://phosphoricons.com), reunidos em `dist/webfonts/icones`. As licenças estão em `LICENCAS.txt`, na mesma pasta.

---

<div align="center">

**SEI Amargosa** · v1.9.0

Desenvolvido com ❤️ para os servidores da Prefeitura Municipal de Amargosa · Bahia · Brasil

[![SEI Pro Lab](https://img.shields.io/badge/baseado%20em-SEI%20Pro%20Lab-6366f1?style=flat-square)](https://sei-pro.github.io/sei-pro)
[![SUFIN/SEAFI](https://img.shields.io/badge/SUFIN-SEAFI-0f1f3d?style=flat-square&logo=gov.br)](https://amargosa.ba.gov.br)
[![Amargosa BA](https://img.shields.io/badge/Amargosa-Bahia%20🌻-f59e0b?style=flat-square)](https://amargosa.ba.gov.br)

*"Tecnologia a serviço do cidadão amargosense."*

</div>
