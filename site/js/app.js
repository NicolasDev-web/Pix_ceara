/* Orquestra a página: preenche os números do texto, troca a cena do palco
   conforme a rolagem, mostra dicas ao passar o mouse, busca de cidade e tabela. */
(function () {
  const P = window.PIX;
  const OURO = '#E8A33D';
  const TEAL = '#0E8A7D';
  const RAMPA = ['#DCE9E5', '#BEDBD3', '#97C8BE', '#6DB1A5', '#3F978A', '#1B7468', '#0A4D45'];
  const CORTES = [10, 25, 40, 50, 60, 70];
  const corAdocao = (v) => RAMPA[CORTES.filter((c) => v >= c).length];
  const FORT = P.fortaleza.id;
  const ALTURA = 32; // altura máxima de uma coluna, em unidades de mapa
  const ALTURA_EMP = 17;
  const $ = (s) => document.querySelector(s);
  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const estreito = window.matchMedia('(max-width: 899px)').matches;

  // ------------------------------------------------------------------ números do texto
  const ref = P.ref, ini = P.ini, ref12 = P.ref12;
  const pct0 = (v) => P.fmtInt(v);
  const sinal = (v) => `${v >= 0 ? '+' : '−'}${P.fmtInt(Math.abs(v))}%`;
  const mil = (n) => (n >= 1e6 ? `${P.fmtDec(n / 1e6, 1)} milhões` : n >= 1e3 ? `${P.fmtDec(n / 1e3, 1)} mil` : P.fmtInt(n));
  const popTxt = (n) => (n >= 1e6 ? `${P.fmtDec(n / 1e6, 1)} milhões` : `${P.fmtInt(n / 1e3)} mil`);
  const reaisMil = (v) => (v >= 1e4 ? `R$ ${P.fmtInt(v / 1e3)} mil` : `R$ ${P.fmtDec(v / 1e3, 1)} mil`);
  const share = (g, i) => (100 * P.recGrupo(g, i)) / P.recTotal(i);

  const semFort = P.ms.filter((m) => m.id !== FORT).sort((a, b) => P.adocao(b, ref) - P.adocao(a, ref));
  const topo = semFort[0], baixo = semFort[semFort.length - 1];
  const cur = P.curioso;
  const top5 = P.maisCresceram.slice(0, 5).map(([m]) => m.nome);
  const listaE = (l) => `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`;
  const ultimoMes = P.meses.length - 1;
  const parcial = (P.raw.meses_parciais || []).filter((m) => m !== P.meses[0]).pop();
  const nomeMesLongo = (aaaamm) => {
    const [a, m] = aaaamm.split('-');
    return ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][+m - 1] + ' de ' + a;
  };

  const V = {
    mesRef: P.rotuloMes(ref), mesIni: P.rotuloMes(ini), mes12: P.rotuloMes(ref12), mesRefCurto: P.rotuloMesCurto(ref),
    totalRec: P.brl(P.recTotal(ref)), valorIni: P.brl(P.recTotal(ini)),
    vezes: P.fmtInt(P.recTotal(ref) / P.recTotal(ini)),
    pessoas: mil(P.soma('pf', ref)), empresas: mil(P.empresas(ref)),
    popFort: pct0((100 * P.fortaleza.pop) / P.popTotal),
    shareFort: pct0(share('fortaleza', ref)), shareFort0: pct0(share('fortaleza', ini)),
    shareRmf: pct0(share('rmf', ref)), shareInt: pct0(share('interior', ref)),
    shareRmf0: pct0(share('rmf', ini)), shareInt0: pct0(share('interior', ini)),
    shareRmfN: pct0(share('rmf', ref)), shareIntN: pct0(share('interior', ref)),
    top10: pct0(P.top10),
    curNome: cur.nome, curPop: popTxt(cur.pop), curValor: P.brl(cur.rec[ref]),
    curPorMorador: reaisMil(cur.rec[ref] / cur.pop), medPorMorador: reaisMil(P.medianaPorMorador),
    adocao0: pct0(P.adocaoMedia(ini)), adocao12: pct0(P.adocaoMedia(ref12)),
    c50_12: P.fmtInt(P.acima50(ref12)), c50: P.fmtInt(P.acima50(ref)),
    adocaoFort: pct0(P.adocao(P.fortaleza, ref)),
    topNome: topo.nome, topVal: pct0(P.adocao(topo, ref)), baixoNome: baixo.nome, baixoVal: pct0(P.adocao(baixo, ref)),
    empNovas: mil(P.empresas(ref) - P.empresas(ref12)),
    empFort: sinal(P.empresasCresc('fortaleza')), empRmf: sinal(P.empresasCresc('rmf')), empInt: sinal(P.empresasCresc('interior')),
    empTop5: `${listaE(top5)}`,
    popAno: P.raw.fonte.match(/\(([^)]*)\)\s*$/)[1].replace('estimativa ', 'estimativa de '),
    mesParcial: parcial ? nomeMesLongo(parcial) : 'o mês corrente',
    geradoEm: P.raw.gerado_em.slice(0, 10).split('-').reverse().join('/'),
  };
  document.querySelectorAll('[data-v]').forEach((el) => {
    const k = el.dataset.v;
    if (k in V) el.textContent = V[k]; else console.warn('data-v sem valor:', k);
  });

  // ------------------------------------------------------------------ waffle (100 quadradinhos)
  (function waffle() {
    const svg = d3.select('#waffle');
    const [nf, nr, ni] = P.waffle;
    const cores = [OURO, TEAL, '#A9D3CB'];
    const seq = [...Array(nf).fill(0), ...Array(nr).fill(1), ...Array(ni).fill(2)];
    // preenche de baixo para cima, da esquerda para a direita (como encher um copo)
    svg.selectAll('rect').data(seq).join('rect')
      .attr('x', (d, i) => (i % 10) * 21.8).attr('y', (d, i) => (9 - Math.floor(i / 10)) * 21.8)
      .attr('width', 19).attr('height', 19).attr('rx', 3).attr('fill', (d) => cores[d])
      .style('--d', (d, i) => `${i * 14}ms`);
    svg.append('title').text(`Se o Pix do Ceará fosse R$ 100: R$ ${nf} em Fortaleza, R$ ${nr} na região metropolitana, R$ ${ni} no interior.`);
  })();

  // ------------------------------------------------------------------ cenas
  const memo = {};
  const lazy = (k, f) => (memo[k] ||= f());

  const chaoAdocao = (i) => lazy('ad' + i, () => new Map(P.ms.map((m) => [m.id, corAdocao(P.adocao(m, i))])));
  const colsValor = () => lazy('cv', () => {
    const max = P.ordenadoRec[0].rec[ref];
    return new Map(P.ms.map((m) => [m.id, { h: (ALTURA * m.rec[ref]) / max, cor: TEAL, larg: m.id === FORT ? 3.4 : 1.5 }]));
  });
  const colsValorFort = () => lazy('cvf', () => new Map([...colsValor()].map(([id, c]) => [id, id === FORT ? { ...c, cor: OURO } : c])));
  const colsPorMorador = () => lazy('cpm', () => {
    const max = Math.max(...P.ms.map((m) => m.rec[ref] / m.pop));
    return new Map(P.ms.map((m) => [m.id, { h: (ALTURA * m.rec[ref]) / m.pop / max, cor: m.id === cur.id ? OURO : TEAL, larg: 1.6 }]));
  });
  const colsEmpresas = () => lazy('ce', () => {
    const max = P.maisCresceram[0][1];
    const ouro = new Set(P.maisCresceram.slice(0, 5).map(([m]) => m.id));
    return new Map(P.ms.map((m) => {
      const c = P.crescEmpresa(m);
      return [m.id, { h: c === null ? 0 : (ALTURA_EMP * Math.max(c, 0)) / max, cor: ouro.has(m.id) ? OURO : TEAL, larg: 1.5 }];
    }));
  });

  let selecionada = null;
  const cenas = {
    hero: { cam: { polar: 1.0, zoom: 1.12, dx: -4 }, deriva: true, chao: new Map() },
    abertura: { cam: { polar: 1.0, zoom: 1.12, y: 8, dx: -4 }, deriva: true, chao: new Map(), cols: colsValor, legenda: 'valor', rotulos: () => [{ id: FORT, texto: 'Fortaleza' }] },
    concentracao: { cam: { foco: FORT, zoom: 1.35, polar: 1.05, azim: 0.3, y: 12, dx: -6, dz: 10 }, chao: new Map(), cols: colsValorFort, legenda: 'valor', tipo: 'valor', rotulos: () => [{ id: FORT, texto: 'Fortaleza' }] },
    eusebio: { cam: { polar: 1.0, zoom: 1.12, azim: -0.25, y: 8, dx: -4 }, chao: new Map(), cols: colsPorMorador, legenda: 'pormorador', tipo: 'pormorador', rotulos: () => [{ id: cur.id, texto: cur.nome }] },
    cresc: { cam: { polar: 0.5, zoom: 0.9 }, chao: new Map(), grafico: 'cresc' },
    fatias: { cam: { polar: 0.5, zoom: 0.9 }, chao: new Map(), grafico: 'fatias' },
    hab20: { cam: { polar: 0.12, zoom: 0.8, dx: -16, dz: -9 }, chao: () => chaoAdocao(ini), legenda: 'adocao', tipo: 'adocao', mes: ini },
    hab25: { cam: { polar: 0.12, zoom: 0.8, dx: -16, dz: -9 }, chao: () => chaoAdocao(ref12), legenda: 'adocao', tipo: 'adocao', mes: ref12 },
    hab26: { cam: { polar: 0.12, zoom: 0.8, dx: -16, dz: -9 }, chao: () => chaoAdocao(ref), legenda: 'adocao', tipo: 'adocao', mes: ref },
    emp: { cam: { polar: 1.0, zoom: 1.12, azim: 0.2, y: 5, dx: -4 }, chao: new Map(), cols: colsEmpresas, legenda: 'emp', tipo: 'emp', rotulos: () => P.maisCresceram.slice(0, 5).map(([m]) => ({ id: m.id, texto: m.nome })) },
    busca: { cam: { polar: 0.15, zoom: 0.9, dx: -14, dz: -4 }, chao: () => chaoAdocao(ref), legenda: 'adocao', tipo: 'adocao', mes: ref, busca: true },
  };

  // ------------------------------------------------------------------ palco
  const palco = $('#palco');
  const tip = $('#tip');
  let cenaAtual = null;

  const mapa = window.MAPA.criar($('#mapa'), {
    aoPassar(id, ev) {
      if (!id || !cenaAtual) { tip.classList.remove('on'); return; }
      mostrarDica(id, ev);
    },
    aoClicar(id) { if (cenas[cenaAtual] && cenas[cenaAtual].busca && id) escolher(id, { rolar: false }); },
  });

  let tempoDica;
  function textoDica(m, c) {
    const nome = `<b>${m.nome}</b>`;
    switch (c.tipo) {
      case 'valor': return `${nome}<br>${P.brl(m.rec[ref])} recebidos (${P.fmtDec((100 * m.rec[ref]) / P.recTotal(ref), 1)}% do estado)`;
      case 'pormorador': return `${nome}<br>${reaisMil(m.rec[ref] / m.pop)} por morador<br>${P.brl(m.rec[ref])} para ${popTxt(m.pop)} moradores`;
      case 'adocao': return `${nome}<br>${P.fmtInt(P.adocao(m, c.mes))} a cada 100 moradores fizeram Pix<br><span>${P.rotuloMes(c.mes)}</span>`;
      case 'emp': {
        const cr = P.crescEmpresa(m);
        return cr === null ? `${nome}<br>menos de 100 empresas no início, fora da comparação` : `${nome}<br>${sinal(cr)} em 12 meses<br>${P.fmtInt(m.pj[ref12])} → ${P.fmtInt(m.pj[ref])} empresas`;
      }
      default: return nome;
    }
  }
  function mostrarDica(id, ev) {
    const c = cenas[cenaAtual], m = P.porId.get(id);
    if (!c || !c.tipo || !m) { tip.classList.remove('on'); return; }
    tip.innerHTML = textoDica(m, c);
    const r = palco.getBoundingClientRect();
    const x = Math.min(Math.max(ev.clientX - r.left, 90), r.width - 90);
    const y = Math.max(ev.clientY - r.top - 12, 60);
    tip.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    tip.classList.add('on');
    clearTimeout(tempoDica);
    if (ev.pointerType && ev.pointerType !== 'mouse') tempoDica = setTimeout(() => tip.classList.remove('on'), 3500);
  }

  // legenda e contador
  const legenda = $('#legenda'), legendaCap = $('#legenda-cap');
  const contador = $('#contador'), contadorN = $('#contador-n'), contadorTxt = $('#contador-txt');
  function montarLegenda(tipo) {
    legenda.innerHTML = '';
    legenda.classList.toggle('on', tipo === 'adocao');
    if (tipo === 'adocao') {
      const rot = ['0', '10', '25', '40', '50', '60', '70+'];
      legenda.innerHTML = `<div class="leg-titulo">Pessoas que fizeram Pix a cada 100 moradores</div><div class="leg-rampa">${RAMPA.map((c, i) => `<span style="--c:${c}"><i></i><em>${rot[i]}</em></span>`).join('')}</div>`;
    }
    const alt = mapa.tipo === '3d' ? 'Altura da coluna' : 'Tamanho do círculo';
    const caps = {
      valor: `${alt} = valor recebido por Pix em ${P.rotuloMes(ref)}`,
      pormorador: `${alt} = valor recebido por morador`,
      emp: `${alt} = crescimento do número de empresas recebendo Pix em 12 meses`,
    };
    legendaCap.textContent = caps[tipo] || '';
    legendaCap.classList.toggle('on', !!caps[tipo]);
  }
  let nAnterior = 0, animN;
  function contar(para) {
    cancelAnimationFrame(animN);
    const de = nAnterior;
    nAnterior = para;
    if (reduz) { contadorN.textContent = P.fmtInt(para); return; }
    const t0 = performance.now();
    (function passo(t) {
      const k = Math.min((t - t0) / 1200, 1), e = 1 - Math.pow(1 - k, 3);
      contadorN.textContent = P.fmtInt(de + (para - de) * e);
      if (k < 1) animN = requestAnimationFrame(passo);
    })(t0);
  }

  let graficos = {};
  function construirGraficos() {
    graficos = { cresc: window.GRAFICOS.crescimento($('#chart-cresc')), fatias: window.GRAFICOS.fatias($('#chart-fatias')) };
  }

  function definirCena(nome) {
    if (nome === cenaAtual || !cenas[nome]) return;
    cenaAtual = nome;
    const c = cenas[nome];
    palco.dataset.cena = nome;
    tip.classList.remove('on');
    const chao = new Map(typeof c.chao === 'function' ? c.chao() : c.chao);
    const cols = c.cols ? new Map(c.cols()) : (c.busca ? new Map() : null);
    const cam = { ...c.cam };
    if (estreito && nome.startsWith('hab')) Object.assign(cam, { zoom: 0.74, dx: 0, dz: -10 });
    if (estreito && c.busca) Object.assign(cam, { zoom: 0.8, dx: 0, dz: -4 });
    if (c.busca && selecionada) {
      chao.set(selecionada, OURO);
      cam.foco = selecionada; cam.zoom = 1.9; cam.polar = 0.3; cam.dx = -6; cam.dz = 0;
    }
    // em "busca" sempre existe um mapa de colunas vazio para o pino
    const rotulos = c.rotulos ? c.rotulos() : (c.busca && selecionada ? [{ id: selecionada, texto: P.porId.get(selecionada).nome }] : []);
    mapa.definirCena({ chao, cols, cam, deriva: c.deriva, rotulos });
    montarLegenda(c.legenda);
    const eHab = nome.startsWith('hab');
    contador.classList.toggle('on', eHab);
    if (eHab) {
      contar(P.acima50(c.mes));
      contadorTxt.textContent = `têm mais de 50 pessoas fazendo Pix a cada 100 moradores (${P.rotuloMesCurto(c.mes)})`;
    } else nAnterior = 0;
    if (c.grafico && graficos[c.grafico]) graficos[c.grafico].mostrar();
  }

  // ------------------------------------------------------------------ rolagem
  const passos = [...document.querySelectorAll('.step')];
  const obs = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.isIntersecting) { passos.forEach((p) => p.classList.remove('ativo')); e.target.classList.add('ativo'); definirCena(e.target.dataset.scene); }
    });
  }, { rootMargin: '-42% 0px -42% 0px' });
  passos.forEach((p) => obs.observe(p));
  new IntersectionObserver((es) => es.forEach((e) => { e.target.classList.toggle('visivel', e.isIntersecting); }), { threshold: 0.35 })
    .observe($('.waffle-fig'));
  new IntersectionObserver((es) => mapa.pausar && mapa.pausar(!es[0].isIntersecting), { rootMargin: '200px' }).observe($('#story'));

  const barra = $('#barra');
  addEventListener('scroll', () => {
    const t = document.documentElement;
    barra.style.transform = `scaleX(${Math.min(1, t.scrollTop / (t.scrollHeight - innerHeight))})`;
  }, { passive: true });

  // ------------------------------------------------------------------ busca de cidade
  const input = $('#cidade'), res = $('#resultado'), lista = $('#lista-cidades');
  [...P.ms].sort((a, b) => a.nome.localeCompare(b.nome, 'pt')).forEach((m) => {
    const o = document.createElement('option'); o.value = m.nome; lista.appendChild(o);
  });
  const porNome = new Map(P.ms.map((m) => [P.semAcento(m.nome), m]));

  function sparkline(m) {
    const w = 300, h = 96, mg = { l: 4, r: 4, t: 8, b: 16 };
    const idx = P.serieMeses;
    const x = d3.scaleLinear([ini, ref], [mg.l, w - mg.r]);
    const ymax = Math.max(80, d3.max(idx, (i) => P.adocao(m, i)));
    const y = d3.scaleLinear([0, ymax], [h - mg.b, mg.t]);
    const ln = (f) => d3.line().curve(d3.curveMonotoneX).x((i) => x(i)).y((i) => y(f(i)))(idx);
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Pix a cada 100 moradores em ${m.nome} e no estado, de ${P.rotuloMesCurto(ini)} a ${P.rotuloMesCurto(ref)}">
      <path d="${ln((i) => P.adocaoMedia(i))}" fill="none" stroke="#6DB1A5" stroke-width="2.5"/>
      <path d="${ln((i) => P.adocao(m, i))}" fill="none" stroke="#9A5E10" stroke-width="3"/>
      <text x="${w - mg.r}" y="${y(P.adocao(m, ref)) - 6}" text-anchor="end" fill="#9A5E10" font-size="11" font-weight="600">${m.nome}</text>
      <text x="${w - mg.r}" y="${y(P.adocaoMedia(ref)) + 14}" text-anchor="end" fill="#0B6F65" font-size="11" font-weight="600">Ceará</text>
      <text x="${mg.l}" y="${h - 3}" fill="#46636A" font-size="10.5">${P.rotuloMesCurto(ini)}</text>
      <text x="${w - mg.r}" y="${h - 3}" text-anchor="end" fill="#46636A" font-size="10.5">${P.rotuloMesCurto(ref)}</text></svg>`;
  }

  async function copiar(txt) {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(txt); return; }
    const ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-999px;top:0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (!ok) throw new Error('copy');
  }

  function escolher(id, { rolar = true } = {}) {
    const m = P.porId.get(id);
    if (!m) return;
    selecionada = id;
    input.value = m.nome;
    history.replaceState(null, '', `#c=${id}`);
    const a = P.adocao(m, ref), a0 = P.adocao(m, ini), est = P.adocaoMedia(ref);
    const cr = P.crescEmpresa(m);
    const rank = P.rankAdocao.get(id);
    const ordem = a >= est ? 'acima' : 'abaixo';
    res.innerHTML = `
      <h3>${m.nome}</h3>
      <p class="grande"><b>${P.fmtInt(a)}</b> a cada 100 moradores fizeram Pix em ${P.rotuloMes(ref)}</p>
      <ul>
        <li>${rank}ª posição entre as 184 cidades (a 1ª é a que mais usa). Fica ${ordem} da média do Ceará, que é ${P.fmtInt(est)}.</li>
        <li>Em ${P.rotuloMes(ini)}, eram ${P.fmtInt(a0)} a cada 100.</li>
        <li>Recebeu ${P.brl(m.rec[ref])} por Pix no mês, com ${P.fmtInt(m.pj[ref])} empresas recebendo${cr === null ? '' : ` (${sinal(cr)} em 12 meses)`}.</li>
      </ul>
      ${sparkline(m)}
      <button type="button" class="compartilhar" id="compartilhar">Compartilhar esta cidade</button>
      <span class="aviso" id="aviso-copia" role="status"></span>`;
    $('#compartilhar').addEventListener('click', async () => {
      const texto = `Em ${m.nome}, ${P.fmtInt(a)} a cada 100 moradores fizeram Pix em ${P.rotuloMes(ref)}. E na sua cidade?`;
      const url = location.href;
      const aviso = $('#aviso-copia');
      try {
        // no celular, abre o menu de compartilhar; no computador, copia o texto
        if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: 'Como o Ceará usa o Pix', text: texto, url }); return; }
        await copiar(`${texto} ${url}`);
        aviso.textContent = 'Texto copiado!';
      } catch (e) {
        if (e && e.name === 'AbortError') return;
        aviso.textContent = 'Não consegui copiar. Copie o endereço da barra do navegador.';
      }
    });
    // atualiza o mapa se a cena de busca estiver na tela
    if (cenaAtual === 'busca') { cenaAtual = null; definirCena('busca'); }
    if (rolar) $('#fim').scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'center' });
  }
  function aoDigitar() {
    const m = porNome.get(P.semAcento(input.value.trim()));
    if (m && m.id !== selecionada) escolher(m.id, { rolar: false });
  }
  input.addEventListener('input', aoDigitar);
  input.addEventListener('change', aoDigitar);
  $('#sorteio').addEventListener('click', () => escolher(P.ms[Math.floor(Math.random() * P.ms.length)].id, { rolar: false }));

  // ------------------------------------------------------------------ tabela
  (function tabela() {
    const corpo = $('#tabela tbody');
    const linhas = P.ms.map((m) => ({
      m, nome: m.nome, pop: m.pop, adoc: P.adocao(m, ref), rec: m.rec[ref] / 1e6, pj: m.pj[ref], cresc: P.crescEmpresa(m),
    }));
    let ordem = { k: 'rec', dir: -1 };
    function desenhar() {
      linhas.sort((a, b) => {
        const va = a[ordem.k], vb = b[ordem.k];
        if (va === null) return 1; if (vb === null) return -1;
        return (typeof va === 'string' ? va.localeCompare(vb, 'pt') : va - vb) * ordem.dir;
      });
      corpo.innerHTML = linhas.map((l) => `<tr><th scope="row">${l.nome}</th><td>${P.fmtInt(l.pop)}</td><td>${P.fmtDec(l.adoc, 1)}</td><td>${P.fmtDec(l.rec, 1)}</td><td>${P.fmtInt(l.pj)}</td><td>${l.cresc === null ? '—' : sinal(l.cresc)}</td></tr>`).join('');
      document.querySelectorAll('#tabela th').forEach((th) => {
        const b = th.querySelector('button');
        if (b) th.setAttribute('aria-sort', b.dataset.k === ordem.k ? (ordem.dir > 0 ? 'ascending' : 'descending') : 'none');
      });
    }
    document.querySelectorAll('#tabela button').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.k;
      ordem = { k, dir: ordem.k === k ? -ordem.dir : (k === 'nome' ? 1 : -1) };
      desenhar();
    }));
    desenhar();
  })();

  // ------------------------------------------------------------------ início
  construirGraficos();
  let adiar;
  addEventListener('resize', () => { clearTimeout(adiar); adiar = setTimeout(() => { construirGraficos(); const c = cenas[cenaAtual]; if (c && c.grafico) graficos[c.grafico].mostrar(); }, 250); });
  definirCena('hero');
  const m0 = (location.hash.match(/^#c=(\d{7})$/) || [])[1];
  if (m0 && P.porId.has(m0)) { escolher(m0, { rolar: false }); setTimeout(() => $('#fim').scrollIntoView({ block: 'center' }), 300); }
  document.documentElement.classList.add('pronto');
})();
