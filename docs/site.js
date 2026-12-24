// Quando a extensão for publicada na Chrome Web Store, cole o endereço dela aqui.
// Os botões e as instruções de instalação do site mudam sozinhos.
const LINK_DA_LOJA = '';

document.documentElement.classList.add('com-js');

if (LINK_DA_LOJA) {
  for (const botao of document.querySelectorAll('[data-instalar]')) {
    botao.href = LINK_DA_LOJA;
    botao.textContent = 'Adicionar ao Chrome';
  }
  for (const el of document.querySelectorAll('[data-sem-loja]')) el.hidden = true;
  for (const el of document.querySelectorAll('[data-com-loja]')) el.hidden = false;
}

const abreMenu = document.querySelector('.abre-menu');
const menu = document.querySelector('.menu');
const mostrarMenu = aberto => {
  menu.classList.toggle('aberto', aberto);
  abreMenu.setAttribute('aria-expanded', String(aberto));
};
abreMenu.addEventListener('click', () => mostrarMenu(!menu.classList.contains('aberto')));
menu.addEventListener('click', evento => { if (evento.target.closest('a')) mostrarMenu(false); });
document.addEventListener('keydown', evento => {
  if (evento.key === 'Escape' && menu.classList.contains('aberto')) {
    mostrarMenu(false);
    abreMenu.focus();
  }
});

const busca = document.querySelector('#busca-funcao');
if (busca) {
  const semAcento = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const grupos = [...document.querySelectorAll('.grupo')].map(el => ({
    el,
    nome: el.dataset.grupo,
    itens: [...el.querySelectorAll('li')].map(li => ({ li, texto: semAcento(li.textContent) })),
  }));
  const botoes = [...document.querySelectorAll('[data-filtro]')];
  const total = document.querySelector('#total-funcoes');
  // No celular a lista completa fica longa, então começa por uma área só.
  let area = matchMedia('(max-width: 720px)').matches ? 'Trabalho em lote' : '';
  const filtrar = () => {
    const palavras = semAcento(busca.value).split(/\s+/).filter(Boolean);
    let visiveis = 0;
    for (const { el, nome, itens } of grupos) {
      let noGrupo = 0;
      for (const { li, texto } of itens) {
        li.hidden = !((!area || area === nome) && palavras.every(palavra => texto.includes(palavra)));
        if (!li.hidden) noGrupo += 1;
      }
      el.hidden = !noGrupo;
      visiveis += noGrupo;
    }
    if (!visiveis) total.textContent = 'Nenhuma função encontrada. Tente outra palavra ou outra área.';
    else total.textContent = visiveis === 1 ? '1 função' : `${visiveis} funções`;
  };
  const escolher = nova => {
    area = nova;
    for (const botao of botoes) botao.setAttribute('aria-pressed', String(botao.dataset.filtro === area));
    filtrar();
  };
  for (const botao of botoes) botao.addEventListener('click', () => escolher(botao.dataset.filtro));
  for (const el of document.querySelectorAll('.busca, .filtros')) el.hidden = false;
  busca.addEventListener('input', () => (busca.value && area ? escolher('') : filtrar()));
  escolher(area);
}

// Cenas animadas. O HTML já traz o estado final (classes p1, p2...), usado sem JavaScript
// e para quem prefere menos movimento. Aqui cada passo é ligado na sua vez, em ciclo.
const pausa = document.querySelector('.pausa');
if (pausa && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const PASSO = 850;
  const FIM = 3600;
  let pausado = false;
  const cenas = [...document.querySelectorAll('.cena')].map(el => {
    const total = Number(el.dataset.passos);
    const mao = el.querySelector('.mao');
    let passo = 0;
    let relogio = 0;
    const desenhar = () => {
      for (let i = 1; i <= total; i += 1) el.classList.toggle(`p${i}`, i <= passo);
    };
    const levarMao = alvo => {
      if (!mao) return;
      mao.classList.toggle('visivel', passo < total);
      if (!alvo) return;
      const caixa = el.getBoundingClientRect();
      const r = alvo.getBoundingClientRect();
      mao.style.transform = `translate(${r.left - caixa.left + r.width / 2 - 4}px, ${r.top - caixa.top + r.height / 2 - 2}px)`;
    };
    const proximo = () => {
      passo = passo >= total ? 0 : passo + 1;
      desenhar();
      levarMao(el.querySelector(`[data-clique="${passo + 1}"]`));
      relogio = setTimeout(proximo, passo >= total ? FIM : PASSO);
    };
    const parar = () => { clearTimeout(relogio); relogio = 0; };
    const cena = { visivel: false, atualizar() {
      if (cena.visivel && !pausado) { if (!relogio) relogio = setTimeout(proximo, PASSO); }
      else parar();
    } };
    new IntersectionObserver(([entrada]) => {
      cena.visivel = entrada.isIntersecting;
      cena.atualizar();
    }, { threshold: .35 }).observe(el);
    desenhar();
    return cena;
  });
  pausa.hidden = false;
  pausa.addEventListener('click', () => {
    pausado = !pausado;
    pausa.querySelector('use').setAttribute('href', pausado ? '#i-play' : '#i-pause');
    pausa.querySelector('span').textContent = pausado ? 'Continuar animações' : 'Pausar animações';
    for (const cena of cenas) cena.atualizar();
  });
}
