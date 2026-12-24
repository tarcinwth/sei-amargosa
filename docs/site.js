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
  const itens = [...document.querySelectorAll('.grupo dl > div')].map(el => ({ el, texto: semAcento(el.textContent) }));
  const total = document.querySelector('#total-funcoes');
  const filtrar = () => {
    const palavras = semAcento(busca.value).split(/\s+/).filter(Boolean);
    let visiveis = 0;
    for (const { el, texto } of itens) {
      el.hidden = !palavras.every(palavra => texto.includes(palavra));
      if (!el.hidden) visiveis += 1;
    }
    for (const grupo of document.querySelectorAll('.grupo')) grupo.hidden = !grupo.querySelector('dl > div:not([hidden])');
    if (!visiveis) total.textContent = 'Nenhuma função encontrada. Tente outra palavra.';
    else total.textContent = visiveis === 1 ? '1 função' : `${visiveis} funções`;
  };
  document.querySelector('.busca').hidden = false;
  busca.addEventListener('input', filtrar);
  filtrar();
}
