/**
 * O que o SEI Amargosa acrescentou ao núcleo: trocar o tipo do documento externo e listar os blocos em que os
 * documentos do processo podem entrar. Telas sintéticas, servidas por um `fetch` falso.
 */

import type { Arvore, DocumentoArvore } from "../src/dominio/arvore";
import { blocosAbertos } from "../src/dominio/blocos";
import { alterarDocumento, tiposParaAlteracao } from "../src/dominio/documento";
import { Sei } from "../src/sei";
import { checar, lanca, secao } from "./util";

const BASE = "https://sei.exemplo.gov.br/sei/controlador.php";
const ALTERAR = `${BASE}?acao=documento_alterar_recebido&id_documento=10&infra_hash=a`;
const ESCOLHER = `${BASE}?acao=bloco_escolher&id_procedimento=1&id_documento=10&infra_hash=b`;

const tela = (tipos: string) => `<html><body><form id="frmDocumentoCadastro" method="post" action="${ALTERAR}">
<select id="selSerie" name="selSerie">${tipos}</select>
<input type="hidden" id="hdnIdSerie" name="hdnIdSerie" value="46">
<input type="hidden" id="hdnFlagDocumentoCadastro" name="hdnFlagDocumentoCadastro" value="1">
<input type="text" id="txtDescricao" name="txtDescricao" value="Compra">
</form></body></html>`;
const TIPOS = '<option value="null">&nbsp;</option><option value="46" selected>Anexo</option><option value="7">Nota Fiscal</option>';
const BLOCOS = `<html><body><form id="frmBlocoEscolher" method="post" action="${ESCOLHER}">
<select id="selBloco" name="selBloco"><option value="null">&nbsp;</option><option value="12">12 - Contratos</option></select>
</form></body></html>`;

function montar(tipos = TIPOS) {
  const posts: URLSearchParams[] = [];
  const resp = (url: string, html: string) =>
    ({ url, status: 200, arrayBuffer: async () => new TextEncoder().encode(html).buffer }) as unknown as Response;
  const fetch = (async (u: string, init?: RequestInit) => {
    if (init?.method === "POST") {
      posts.push(new URLSearchParams(String(init.body ?? "")));
      return resp(`${BASE}?acao=arvore_visualizar`, "<html><body>ok</body></html>");
    }
    return resp(u, u.includes("bloco_escolher") ? BLOCOS : tela(tipos));
  }) as unknown as typeof globalThis.fetch;
  const documento = {
    id: "10",
    numero: "0000010",
    titulo: "Anexo Compra",
    externo: true,
    nivel: "publico",
    acoes: [ALTERAR, ESCOLHER],
    botoes: [],
  } as unknown as DocumentoArvore;
  const arvore = { idProcedimento: "1", protocolo: "1/2026", nivel: "publico", documentos: [documento], acoesProcesso: [], links: [ESCOLHER] } as unknown as Arvore;
  const sei = new Sei(ALTERAR, null, { fetch });
  Object.assign(sei, {
    localizar: async () => ({ idProcedimento: "1", idDocumento: "10", linkArvore: "" }),
    arvore: async () => arvore,
  });
  return { sei, posts };
}

export async function verificarTipoEBlocos(): Promise<void> {
  secao("documento: trocar o tipo");
  {
    const { sei, posts } = montar();
    const tipos = await tiposParaAlteracao(sei, "0000010");
    checar("tipos da tela, sem a opção vazia", JSON.stringify(tipos) === '[{"id":"46","nome":"Anexo"},{"id":"7","nome":"Nota Fiscal"}]', tipos);
    const p = await alterarDocumento(sei, "0000010", { tipo: "7" }, { aplicar: false });
    checar("prévia: antes e depois, sem envio", p.mudancas[0]?.antes === "Anexo" && p.mudancas[0].depois === "Nota Fiscal" && !posts.length, p);
    const r = await alterarDocumento(sei, "0000010", { tipo: "7" }, { aplicar: true });
    checar("grava os dois campos do tipo", r.aplicado && posts[0]?.get("selSerie") === "7" && posts[0].get("hdnIdSerie") === "7", String(posts[0]));
    checar("não mexe na descrição", posts[0]?.get("txtDescricao") === "Compra");
    checar("flag que o SEI exige para salvar", posts[0]?.get("hdnFlagDocumentoCadastro") === "2");
  }
  {
    const { sei, posts } = montar();
    const r = await alterarDocumento(sei, "0000010", { tipo: "46" }, { aplicar: true });
    checar("mesmo tipo: nada a enviar", !r.aplicado && !posts.length, r);
    const e = await lanca(() => alterarDocumento(sei, "0000010", { tipo: "99" }, { aplicar: true }));
    checar("tipo que o SEI não oferece: recusa", e?.codigo === "SEI_ACAO_INDISPONIVEL" && !posts.length, e);
    const vazia = montar("");
    const e2 = await lanca(() => alterarDocumento(vazia.sei, "0000010", { tipo: "7" }, { aplicar: true }));
    checar("lista vazia (documento interno): recusa", e2?.codigo === "SEI_ACAO_INDISPONIVEL" && !vazia.posts.length, e2);
  }

  secao("blocos: em que o documento pode entrar");
  {
    const { sei } = montar();
    const b = await blocosAbertos(sei, "0000010");
    checar("lista do próprio SEI, sem a opção vazia", JSON.stringify(b) === '[{"id":"12","texto":"12 - Contratos"}]', b);
  }
}
