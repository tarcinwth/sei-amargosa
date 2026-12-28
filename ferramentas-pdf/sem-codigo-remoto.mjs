/**
 * Portao "sem codigo hospedado remotamente" (Manifest V3).
 *
 * A Chrome Web Store recusou a versao 1.9.0 (ref. "Blue Argon", 28/12/2026)
 * por causa do tesseract.js: ele sabe montar um worker com `importScripts` de
 * um endereco qualquer dentro de um Blob, e traz enderecos de CDN como padrao.
 * A extensao nunca usou esse caminho, mas a revisao le o texto do pacote, nao
 * o fluxo. Trocar so o endereco nao bastou: o mecanismo tambem precisa sair.
 *
 * Aqui ele sai na origem, durante o build:
 * - tesseract.js (pagina): so sabe abrir o worker pelo caminho recebido;
 * - tesseract.js (worker): carrega o core por um nome fixo, dentro do pacote;
 * - pdf.js: perde o "CDN wrapper", que fazia `import()` de um endereco em Blob;
 * - regenerator-runtime: perde o recuo com `Function("...")`.
 *
 * Cada troca exige achar o trecho exato. Se uma atualizacao de biblioteca mudar
 * o trecho, o build para, em vez de publicar o codigo antigo sem aviso.
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

function trocar(texto, de, para, onde) {
  const vezes = texto.split(de).length - 1;
  if (vezes !== 1) throw new Error(`${onde}: esperava 1 ocorrencia de "${de.slice(0, 60)}", achei ${vezes}`);
  return texto.replace(de, () => para);
}

const CORE = "core/tesseract-core-simd-lstm.wasm.js";
const REGENERATOR = 'Function("r", "regeneratorRuntime = r")(runtime);';

const CDN_WRAPPER = `    this._createCDNWrapper = url => {
      const wrapper = \`await import("\${url}");\`;
      return URL.createObjectURL(new Blob([wrapper], {
        type: "text/javascript"
      }));
    };
`;
const USO_DO_WRAPPER = "workerSrc = PDFWorker._createCDNWrapper(new URL(workerSrc, window.location).href);";

/** Modulos das bibliotecas trocados inteiros ou em parte. */
const MODULOS = [
  {
    filtro: /tesseract\.js[\\/]src[\\/]worker[\\/]browser[\\/]spawnWorker\.js$/,
    mudar: () => "module.exports = ({ workerPath }) => new Worker(workerPath);\n",
  },
  {
    filtro: /tesseract\.js[\\/]src[\\/]worker[\\/]browser[\\/]defaultOptions\.js$/,
    mudar: () => "module.exports = { logger: () => {} };\n",
  },
  {
    filtro: /regenerator-runtime[\\/]runtime\.js$/,
    mudar: (texto) => trocar(texto, REGENERATOR, "throw accidentalStrictMode;", "regenerator-runtime"),
  },
  {
    filtro: /pdfjs-dist[\\/]build[\\/]pdf\.mjs$/,
    mudar: (texto) =>
      trocar(
        trocar(texto, CDN_WRAPPER, "", "pdf.js"),
        USO_DO_WRAPPER,
        'throw new Error("O worker do pdf.js precisa estar no pacote da extensao.");',
        "pdf.js",
      ),
  },
];

/** Plugin do esbuild. */
export const semCodigoRemoto = {
  name: "sem-codigo-remoto",
  setup(build) {
    for (const { filtro, mudar } of MODULOS) {
      build.onLoad({ filter: filtro }, async ({ path }) => ({
        contents: mudar(await readFile(path, "utf8")),
        loader: "js",
      }));
    }
  },
};

/** O worker do tesseract.js vem pronto e minificado: as trocas sao no texto. */
export async function adaptarWorkerTesseract(caminho) {
  const onde = "tesseract/worker.min.js";
  let texto = await readFile(caminho, "utf8");
  texto = trocar(texto, ".g.importScripts(l)", `.g.importScripts("${CORE}")`, onde);
  texto = trocar(texto, '"https://cdn.jsdelivr.net/npm/tesseract.js-core@v".concat(h.substring(1))', `"${CORE}"`, onde);
  texto = trocar(
    texto,
    '"https://cdn.jsdelivr.net/npm/@tesseract.js-data/".concat(i,m?"/4.0.0_best_int":"/4.0.0")',
    '"lang"',
    onde,
  );
  texto = trocar(texto, 'Function("r","regeneratorRuntime = r")(i)', "void 0", onde);
  await writeFile(caminho, texto);
}

/** O que nao pode aparecer nos arquivos gerados. */
const PROIBIDOS = [
  ["endereco de CDN", /jsdelivr|unpkg|cdnjs/i],
  ["importScripts montado em texto", /[`'"]importScripts\(/],
  ["import() montado em texto", /[`'"](?:await )?import\(["']?\$\{/],
  ["Function(texto)", /[^\w.]Function\(\s*["'`]r["'`]/],
];

async function arquivosJs(pasta) {
  const achados = [];
  for (const item of await readdir(pasta, { withFileTypes: true })) {
    const caminho = join(pasta, item.name);
    if (item.isDirectory()) achados.push(...(await arquivosJs(caminho)));
    else if (/\.m?js$/.test(item.name)) achados.push(caminho);
  }
  return achados;
}

/** Lanca erro se algum .js/.mjs das pastas tiver um dos trechos proibidos. */
export async function conferirPastas(pastas) {
  const problemas = [];
  let total = 0;
  for (const pasta of pastas) {
    for (const arquivo of await arquivosJs(pasta)) {
      total += 1;
      const texto = await readFile(arquivo, "utf8");
      for (const [nome, padrao] of PROIBIDOS) if (padrao.test(texto)) problemas.push(`${nome}: ${arquivo}`);
    }
  }
  if (problemas.length) throw new Error(`codigo remoto no pacote:\n  ${problemas.join("\n  ")}`);
  return total;
}
