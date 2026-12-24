// Roda antes de a pagina inicial aparecer. O SEI desenha as duas listas lado a lado e a
// extensao as reorganiza depois; sem isto a pessoa ve a troca de lugar a cada abertura.
// A classe sai em mostrarPaginaInicialPro() (sei-pro.js). Se algo falhar, o proprio CSS
// (amg-inicio.css) volta a mostrar a pagina.
if (window.top === window && new URLSearchParams(window.location.search).get('acao') === 'procedimento_controlar') {
    document.documentElement.classList.add('amg-organizando');
}
