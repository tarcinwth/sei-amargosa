/**
 * Traduz o que está na tela do Organizar para as opções de `organizarPdf`.
 *
 * A tela numera as páginas a partir de 1 e o motor trabalha com índices a partir
 * de 0. A conversão fica só aqui: quando ela faltava, remover a página 4 de 4
 * entregava as páginas 2, 3 e 4, sem aviso.
 */

export interface PaginaNaTela {
  /** Número da página no documento original, 1-based. */
  original: number;
  /** Giro pedido, em graus (pode passar de 360 ou ser negativo). */
  giro: number;
  removida: boolean;
}

export function opcoesDaOrganizacao(paginas: readonly PaginaNaTela[]): {
  ordem: number[];
  rotacoes?: Record<number, number>;
} {
  const ativas = paginas.filter((p) => !p.removida);
  const rotacoes: Record<number, number> = {};
  for (const p of ativas) {
    const giro = ((p.giro % 360) + 360) % 360;
    if (giro !== 0) rotacoes[p.original - 1] = giro;
  }
  return {
    ordem: ativas.map((p) => p.original - 1),
    rotacoes: Object.keys(rotacoes).length ? rotacoes : undefined,
  };
}
