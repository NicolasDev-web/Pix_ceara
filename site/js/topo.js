/* Barra fixa do topo (páginas de estado e do Brasil): menu de estados com busca, setas e atalhos
   para as partes. Os links levam a cena atual (#cena=hab26), e a página de destino abre nela.
   Carregar depois de app.js / brasil.js: as cenas que não valem para o estado já saíram da página. */
(function () {
  const { semAcento } = window.UTIL;
  const $ = (s) => document.querySelector(s);
  const topo = $('#topo'), botao = $('#topo-botao'), painel = $('#topo-painel'), busca = $('#topo-busca'), vazio = $('#topo-vazio');
  const passos = [...document.querySelectorAll('.step')];
  const passoDe = (cena) => passos.find((p) => p.dataset.scene === cena);

  // ------------------------------------------------------------------ partes
  const partes = [...document.querySelectorAll('#topo-partes a')].map((a) => ({ a, cenas: a.dataset.cenas.split(' ') }));
  const parteDe = (cena) => partes.find((p) => p.cenas.includes(cena));
  const inicioDe = (parte) => parte && parte.cenas.map(passoDe).find(Boolean);
  // a própria cena ou, se este estado não a tem, a primeira da mesma parte
  const destinoDe = (cena) => passoDe(cena) || inicioDe(parteDe(cena));

  function irPara(passo) { passo.scrollIntoView({ behavior: 'instant', block: 'start' }); }

  partes.forEach((p) => {
    const passo = inicioDe(p);
    if (!passo) { p.a.hidden = true; return; }
    p.a.addEventListener('click', (ev) => {
      ev.preventDefault();
      fechar();
      irPara(passo);
      // quem navega por teclado ou leitor de tela continua a partir do título da parte
      const titulo = passo.querySelector('h2');
      titulo.tabIndex = -1;
      titulo.focus({ preventScroll: true });
    });
  });

  // ------------------------------------------------------------------ cena atual
  const links = [...topo.querySelectorAll('a[data-pagina]')].map((a) => ({ a, base: a.getAttribute('href') }));
  function marcarCena(cena) {
    const atual = parteDe(cena);
    partes.forEach((p) => { if (p === atual) p.a.setAttribute('aria-current', 'true'); else p.a.removeAttribute('aria-current'); });
    links.forEach(({ a, base }) => a.setAttribute('href', atual ? `${base}#cena=${cena}` : base));
  }
  const obs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) marcarCena(e.target.dataset.scene); }), { rootMargin: '-42% 0px -42% 0px' });
  passos.forEach((p) => obs.observe(p));

  function abrirNaCena() {
    const cena = (location.hash.match(/^#cena=(\w+)$/) || [])[1];
    if (!cena) return;
    history.replaceState(null, '', location.pathname + location.search);
    const passo = destinoDe(cena);
    if (!passo) return;
    irPara(passo);
    // as fontes podem mudar a altura dos textos; corrige só se o leitor ainda não rolou
    const y = scrollY;
    document.fonts.ready.then(() => { if (Math.abs(scrollY - y) < 2) irPara(passo); });
  }
  abrirNaCena();
  addEventListener('hashchange', abrirNaCena);

  // ------------------------------------------------------------------ painel de estados
  const itens = [...painel.querySelectorAll('li')].map((li) => ({ li, a: li.querySelector('a'), uf: li.dataset.uf.toLowerCase(), nome: semAcento(li.dataset.nome) }));
  const secoes = [...painel.querySelectorAll('section')];
  const br = painel.querySelector('.topo-br');
  let achados = [];
  function filtrar() {
    const t = semAcento(busca.value.trim());
    // a sigla exata vem primeiro; depois, nomes que começam com o texto; por fim, os que o contêm
    const peso = (i) => (i.uf === t ? 0 : i.nome.startsWith(t) ? 1 : i.nome.includes(t) ? 2 : 3);
    achados = t ? itens.filter((i) => peso(i) < 3).sort((a, b) => peso(a) - peso(b)) : [];
    itens.forEach((i) => { i.li.hidden = !!t && !achados.includes(i); });
    secoes.forEach((s) => { s.hidden = !s.querySelector('li:not([hidden])'); });
    br.hidden = !!t;
    vazio.textContent = t && !achados.length ? 'Nenhum estado com esse nome ou sigla.' : '';
  }
  const aberto = () => !painel.hidden;
  function abrir() {
    busca.value = '';
    filtrar();
    painel.hidden = false;
    painel.scrollTop = 0;
    botao.setAttribute('aria-expanded', 'true');
    // no celular, focar a busca abriria o teclado por cima da lista
    if (matchMedia('(pointer: fine)').matches) busca.focus({ preventScroll: true }); else botao.focus({ preventScroll: true });
  }
  function fechar(devolverFoco) {
    if (!aberto()) return;
    painel.hidden = true;
    botao.setAttribute('aria-expanded', 'false');
    if (devolverFoco) botao.focus({ preventScroll: true });
  }
  botao.addEventListener('click', () => (aberto() ? fechar(true) : abrir()));
  document.querySelectorAll('[data-abrir-estados]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); abrir(); }));
  busca.addEventListener('input', filtrar);
  busca.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && achados.length) { ev.preventDefault(); achados[0].a.click(); } });
  document.addEventListener('click', (ev) => { if (!topo.contains(ev.target)) fechar(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && aberto()) fechar(true); });
  topo.addEventListener('focusout', (ev) => { if (ev.relatedTarget && !topo.contains(ev.relatedTarget)) fechar(); });
  // clicar no estado (ou no Brasil) em que já se está só fecha o painel
  painel.addEventListener('click', (ev) => { const a = ev.target.closest('a[aria-current]'); if (a) { ev.preventDefault(); fechar(true); } });
  addEventListener('pageshow', (ev) => { if (ev.persisted) fechar(); });
})();
