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

// Lista de funções: cada área abre ao clicar, e a busca abre as que têm resultado.
const busca = document.querySelector('#busca-funcao');
if (busca) {
  const semAcento = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const grupos = [...document.querySelectorAll('.grupo')].map(el => ({
    el,
    itens: [...el.querySelectorAll('li')].map(li => ({ li, texto: semAcento(li.textContent) })),
  }));
  const total = document.querySelector('#total-funcoes');
  const convite = total.textContent;
  const abrirTodas = document.querySelector('#abrir-todas');
  const rotular = () => {
    abrirTodas.textContent = grupos.every(({ el }) => el.open) ? 'Recolher tudo' : 'Mostrar tudo';
  };
  const filtrar = () => {
    const palavras = semAcento(busca.value).split(/\s+/).filter(Boolean);
    let visiveis = 0;
    for (const { el, itens } of grupos) {
      let noGrupo = 0;
      for (const { li, texto } of itens) {
        li.hidden = !palavras.every(palavra => texto.includes(palavra));
        if (!li.hidden) noGrupo += 1;
      }
      el.hidden = !noGrupo;
      el.open = palavras.length > 0 && noGrupo > 0;
      visiveis += noGrupo;
    }
    abrirTodas.hidden = palavras.length > 0;
    if (!palavras.length) total.textContent = convite;
    else if (!visiveis) total.textContent = 'Nenhuma função encontrada. Tente outra palavra.';
    else total.textContent = visiveis === 1 ? '1 função encontrada' : `${visiveis} funções encontradas`;
  };
  abrirTodas.addEventListener('click', () => {
    const abrir = !grupos.every(({ el }) => el.open);
    for (const { el } of grupos) el.open = abrir;
  });
  for (const { el } of grupos) el.addEventListener('toggle', rotular);
  document.querySelector('.busca').hidden = false;
  abrirTodas.hidden = false;
  busca.addEventListener('input', filtrar);
}

const comMovimento = !matchMedia('(prefers-reduced-motion: reduce)').matches;

// Abas das demonstrações. Passam sozinhas até a pessoa escolher uma.
for (const area of document.querySelectorAll('[data-abas]')) {
  const abas = [...area.querySelectorAll('[role=tab]')];
  let sozinha = comMovimento;
  const mostrar = nova => {
    for (const aba of abas) {
      const ativa = aba === nova;
      aba.setAttribute('aria-selected', String(ativa));
      aba.tabIndex = ativa ? 0 : -1;
      document.getElementById(aba.getAttribute('aria-controls')).hidden = !ativa;
    }
  };
  const vizinha = passo => {
    const atual = abas.findIndex(aba => aba.getAttribute('aria-selected') === 'true');
    return abas[(atual + passo + abas.length) % abas.length];
  };
  for (const aba of abas) aba.addEventListener('click', () => { sozinha = false; mostrar(aba); });
  area.querySelector('[role=tablist]').addEventListener('keydown', evento => {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[evento.key];
    if (!passo) return;
    evento.preventDefault();
    sozinha = false;
    const nova = vizinha(passo);
    mostrar(nova);
    nova.focus();
  });
  area.addEventListener('cena-fim', () => { if (sozinha) mostrar(vizinha(1)); });
}

// Cenas animadas. O HTML já traz o estado final (classes p1, p2...), usado sem JavaScript
// e para quem prefere menos movimento. Aqui cada passo é ligado na sua vez, em ciclo.
const pausas = [...document.querySelectorAll('.pausa')];
if (pausas.length && comMovimento) {
  const PASSO = 850;
  const FIM = 2800;
  let pausado = false;
  const cenas = [...document.querySelectorAll('.cena')].map(el => {
    const total = Number(el.dataset.passos);
    const mao = el.querySelector('.mao');
    let passo = 0;
    let relogio = 0;
    const desenhar = () => {
      for (let i = 1; i <= total; i += 1) el.classList.toggle(`p${i}`, i <= passo);
    };
    const levarMao = () => {
      if (!mao) return;
      mao.classList.toggle('visivel', passo < total);
      const alvo = el.querySelector(`[data-clique="${passo + 1}"]`);
      if (!alvo) return;
      const caixa = el.getBoundingClientRect();
      const r = alvo.getBoundingClientRect();
      mao.style.transform = `translate(${r.left - caixa.left + r.width / 2 - 4}px, ${r.top - caixa.top + r.height / 2 - 2}px)`;
    };
    const proximo = () => {
      if (passo >= total) {
        passo = 0;
        el.dispatchEvent(new Event('cena-fim', { bubbles: true }));
      } else {
        passo += 1;
      }
      desenhar();
      levarMao();
      relogio = setTimeout(proximo, passo >= total ? FIM : PASSO);
    };
    const cena = { visivel: false, atualizar() {
      if (cena.visivel && !pausado) {
        if (!relogio) relogio = setTimeout(proximo, PASSO);
      } else {
        clearTimeout(relogio);
        relogio = 0;
      }
    } };
    new IntersectionObserver(entradas => {
      cena.visivel = entradas[entradas.length - 1].isIntersecting;
      if (!cena.visivel) {
        passo = 0;
        desenhar();
      }
      cena.atualizar();
    }, { threshold: .3 }).observe(el);
    desenhar();
    return cena;
  });
  for (const botao of pausas) {
    botao.hidden = false;
    botao.addEventListener('click', () => {
      pausado = !pausado;
      document.documentElement.classList.toggle('parado', pausado);
      for (const outro of pausas) {
        outro.querySelector('use').setAttribute('href', pausado ? '#i-play' : '#i-pause');
        outro.querySelector('span').textContent = pausado ? 'Continuar animações' : 'Pausar animações';
      }
      for (const cena of cenas) cena.atualizar();
    });
  }

  const chegada = new IntersectionObserver(entradas => {
    for (const { target, isIntersecting } of entradas) {
      if (!isIntersecting) continue;
      target.classList.add('visto');
      chegada.unobserve(target);
    }
  }, { threshold: .12 });
  for (const el of document.querySelectorAll('.mosaico article, .grupo, .novas li, .mesa > *')) {
    el.classList.add('surge');
    chegada.observe(el);
  }
}
