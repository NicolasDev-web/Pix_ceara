/* Gráficos 2D animados (D3 + SVG): crescimento do Pix e fatias por região. */
(function () {
  const P = window.PIX;
  const TINTA = '#14323A';
  const TINTA_SUAVE = '#46636A';
  const TEAL = '#0E8A7D';
  const TEAL_ESCURO = '#0B6F65';
  const TEAL_CLARO = '#A9D3CB';
  const OURO = '#E8A33D';
  const OURO_ESCURO = '#9A5E10';
  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const anos = (() => {
    const lista = [];
    P.serieMeses.forEach((i) => { if (P.meses[i].endsWith('-01')) lista.push([i, P.meses[i].slice(0, 4)]); });
    return lista;
  })();

  function preparar(svgEl, titulo, descricao) {
    const box = svgEl.parentElement.getBoundingClientRect();
    const w = Math.max(280, Math.round(box.width));
    const h = Math.max(220, Math.round(box.height));
    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', titulo);
    svg.append('title').text(titulo);
    svg.append('desc').text(descricao);
    return { svg, w, h };
  }

  function eixoX(g, x, h, m) {
    anos.forEach(([i, a]) => {
      g.append('text').attr('x', x(i)).attr('y', h - m.b + 22).attr('text-anchor', 'middle')
        .attr('fill', TINTA_SUAVE).attr('font-size', 12).text(a);
      g.append('line').attr('x1', x(i)).attr('x2', x(i)).attr('y1', h - m.b).attr('y2', h - m.b + 5).attr('stroke', TINTA_SUAVE).attr('stroke-opacity', 0.5);
    });
  }

  // R$ 500 bi, R$ 1 tri, R$ 1,5 tri, R$ 200 mi
  const eixoFmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
  const rotuloEixo = (t) => (t >= 1e12 ? `R$ ${eixoFmt.format(t / 1e12)} tri` : t >= 1e9 ? `R$ ${eixoFmt.format(t / 1e9)} bi` : `R$ ${eixoFmt.format(t / 1e6)} mi`);

  // ---------------------------------------------------------------- crescimento
  function crescimento(svgEl) {
    const i0 = P.ini, i1 = P.ref;
    const total = P.serieMeses.map((i) => P.recTotal(i));
    const v0 = total[0], v1 = total[total.length - 1];
    const { svg, w, h } = preparar(
      svgEl,
      `Linha do valor mensal recebido por Pix ${P.nomes.no}, de ${P.rotuloMesCurto(i0)} a ${P.rotuloMesCurto(i1)}`,
      `Sobe de ${P.brl(v0)} para ${P.brl(v1)} por mês, cerca de ${Math.round(v1 / v0)} vezes mais.`
    );
    const m = { t: 70, r: w < 480 ? 20 : 36, b: 40, l: 64 };
    const x = d3.scaleLinear([i0, i1], [m.l, w - m.r]);
    const topo = d3.max(total) * 1.08;
    const y = d3.scaleLinear([0, topo], [h - m.b, m.t]);
    const g = svg.append('g');

    y.ticks(4).forEach((t) => {
      g.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(t)).attr('y2', y(t)).attr('stroke', TINTA).attr('stroke-opacity', t === 0 ? 0.5 : 0.12);
      if (t > 0) g.append('text').attr('x', m.l - 8).attr('y', y(t) + 4).attr('text-anchor', 'end').attr('fill', TINTA_SUAVE).attr('font-size', 12).text(rotuloEixo(t));
    });
    eixoX(g, x, h, m);

    const pontos = P.serieMeses.map((i, k) => [x(i), y(total[k])]);
    const linha = d3.line().curve(d3.curveMonotoneX)(pontos);
    const area = d3.area().curve(d3.curveMonotoneX).x((d) => d[0]).y0(h - m.b).y1((d) => d[1])(pontos);

    const clipId = 'clip-cresc';
    const clip = svg.append('defs').append('clipPath').attr('id', clipId).append('rect')
      .attr('x', 0).attr('y', 0).attr('height', h).attr('width', reduz ? w : 0);
    g.append('path').attr('d', area).attr('fill', TEAL).attr('fill-opacity', 0.14).attr('clip-path', `url(#${clipId})`);
    const trilha = g.append('path').attr('d', linha).attr('fill', 'none').attr('stroke', TEAL).attr('stroke-width', 3.5).attr('stroke-linecap', 'round').attr('clip-path', `url(#${clipId})`);

    // início e fim
    const [xa, ya] = pontos[0];
    const [xb, yb] = pontos[pontos.length - 1];
    const ini = g.append('g').attr('opacity', reduz ? 1 : 0).attr('class', 'anot-ini');
    const alto = Math.max(m.t + 40, ya - 270);
    ini.append('line').attr('x1', xa).attr('x2', xa).attr('y1', ya - 8).attr('y2', alto + 8).attr('stroke', TEAL_ESCURO).attr('stroke-width', 1.5).attr('stroke-dasharray', '3 4');
    ini.append('circle').attr('cx', xa).attr('cy', ya).attr('r', 5).attr('fill', TEAL_ESCURO);
    ini.append('text').attr('x', xa + 10).attr('y', alto + 4).attr('fill', TINTA).attr('font-family', 'Fraunces, serif').attr('font-size', 26).attr('font-weight', 600).text(P.brl(v0));
    ini.append('text').attr('x', xa + 10).attr('y', alto + 22).attr('fill', TINTA_SUAVE).attr('font-size', 12).text(`${P.rotuloMesCurto(i0)}, primeiro mês completo`);
    const fim = g.append('g').attr('opacity', reduz ? 1 : 0).attr('class', 'anot-fim');
    fim.append('circle').attr('cx', xb).attr('cy', yb).attr('r', 7).attr('fill', OURO).attr('stroke', TINTA).attr('stroke-width', 2);
    fim.append('text').attr('x', xb).attr('y', yb - 44).attr('text-anchor', 'end').attr('fill', TINTA).attr('font-family', 'Fraunces, serif').attr('font-size', 32).attr('font-weight', 600).text(P.brl(v1));
    fim.append('text').attr('x', xb).attr('y', yb - 24).attr('text-anchor', 'end').attr('fill', OURO_ESCURO).attr('font-size', 13).attr('font-weight', 600).text(`${Math.round(v1 / v0)} vezes mais, por mês`);

    return {
      mostrar() {
        if (reduz) return;
        clip.interrupt().attr('width', 0).transition().duration(2600).ease(d3.easeCubicInOut).attr('width', w);
        ini.interrupt().attr('opacity', 0).transition().delay(300).duration(600).attr('opacity', 1);
        fim.interrupt().attr('opacity', 0).transition().delay(2300).duration(700).attr('opacity', 1);
      },
    };
  }

  // ---------------------------------------------------------------- fatias
  function fatias(svgEl) {
    const chaves = P.grupos;
    const serie = P.serieMeses.map((i) => {
      const t = P.recTotal(i);
      const d = { i };
      chaves.forEach((k) => { d[k] = P.recGrupo(k, i) / t; });
      return d;
    });
    const f0 = serie[0], f1 = serie[serie.length - 1];
    const pct = (v) => Math.round(v * 100);
    const nomes = { capital: P.uf.cap_legenda, rm: 'Região metropolitana', interior: 'Interior' };
    const { svg, w, h } = preparar(
      svgEl,
      `Quanto do Pix ${P.nomes.do} fica em cada região, mês a mês`,
      chaves.map((k) => `${nomes[k]}: de ${pct(f0[k])}% para ${pct(f1[k])}%`).join('; ') + '.'
    );
    const m = { t: 40, r: 20, b: 40, l: w < 480 ? 40 : 52 };
    const x = d3.scaleLinear([P.ini, P.ref], [m.l, w - m.r]);
    const y = d3.scaleLinear([0, 1], [h - m.b, m.t]);
    const g = svg.append('g');
    const cores = { capital: OURO, rm: TEAL, interior: TEAL_CLARO };
    const empilhado = d3.stack().keys(chaves)(serie);

    const clipId = 'clip-fatias';
    const clip = svg.append('defs').append('clipPath').attr('id', clipId).append('rect').attr('x', 0).attr('y', 0).attr('height', h).attr('width', reduz ? w : 0);
    const gerar = d3.area().curve(d3.curveMonotoneX).x((d) => x(d.data.i)).y0((d) => y(d[0])).y1((d) => y(d[1]));
    const areas = g.append('g').attr('clip-path', `url(#${clipId})`);
    empilhado.forEach((camada) => {
      areas.append('path').attr('d', gerar(camada)).attr('fill', cores[camada.key]).attr('stroke', '#EEF3F0').attr('stroke-width', 1.5);
    });
    [0, 0.25, 0.5, 0.75, 1].forEach((t) => {
      g.append('text').attr('x', m.l - 8).attr('y', y(t) + 4).attr('text-anchor', 'end').attr('fill', TINTA_SUAVE).attr('font-size', 12).text(`${t * 100}%`);
    });
    eixoX(g, x, h, m);

    // rótulos diretos, dentro de cada faixa, no lado direito (e valores iniciais no esquerdo)
    const rot = g.append('g').attr('opacity', reduz ? 1 : 0).attr('class', 'rotulos');
    const corTexto = { capital: TINTA, rm: '#FFFFFF', interior: TINTA };
    chaves.forEach((k, idx) => {
      const c = empilhado[idx];
      const ultimo = c[c.length - 1];
      const primeiro = c[0];
      const meio = (y(ultimo[0]) + y(ultimo[1])) / 2;
      const meio0 = (y(primeiro[0]) + y(primeiro[1])) / 2;
      rot.append('text').attr('x', w - m.r - 10).attr('y', meio - 4).attr('text-anchor', 'end').attr('fill', corTexto[k])
        .attr('font-family', 'Fraunces, serif').attr('font-weight', 600).attr('font-size', 26).text(`${pct(f1[k])}%`);
      rot.append('text').attr('x', w - m.r - 10).attr('y', meio + 14).attr('text-anchor', 'end').attr('fill', corTexto[k]).attr('font-size', 12.5).attr('font-weight', 600).text(nomes[k]);
      rot.append('text').attr('x', m.l + 10).attr('y', meio0 + 5).attr('fill', corTexto[k]).attr('font-size', 14).attr('font-weight', 600).text(`${pct(f0[k])}%`);
    });
    return {
      mostrar() {
        if (reduz) return;
        clip.interrupt().attr('width', 0).transition().duration(2400).ease(d3.easeCubicInOut).attr('width', w);
        rot.interrupt().attr('opacity', 0).transition().delay(1900).duration(700).attr('opacity', 1);
      },
    };
  }

  // ---------------------------------------------------------------- linhas (fatia de cada região, em %)
  // Uma linha por série, todas em verde e a de destaque em dourado escuro. O nome de cada série fica
  // escrito na ponta da linha, então a cor nunca é a única pista.
  function linhas(svgEl, { titulo, descricao, series }) {
    const { svg, w, h } = preparar(svgEl, titulo, descricao);
    const estreito = w < 480;
    const m = { t: 40, r: estreito ? 124 : 150, b: 40, l: estreito ? 36 : 52 };
    const fonte = estreito ? 11.5 : 12.5;
    const x = d3.scaleLinear([P.ini, P.ref], [m.l, w - m.r]);
    const topo = Math.min(100, Math.ceil((d3.max(series, (s) => d3.max(s.valores)) * 1.1) / 10) * 10);
    const y = d3.scaleLinear([0, topo], [h - m.b, m.t]);
    const g = svg.append('g');
    y.ticks(5).forEach((t) => {
      g.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(t)).attr('y2', y(t)).attr('stroke', TINTA).attr('stroke-opacity', t === 0 ? 0.5 : 0.12);
      g.append('text').attr('x', m.l - 8).attr('y', y(t) + 4).attr('text-anchor', 'end').attr('fill', TINTA_SUAVE).attr('font-size', 12).text(`${t}%`);
    });
    eixoX(g, x, h, m);

    const clipId = 'clip-linhas';
    const clip = svg.append('defs').append('clipPath').attr('id', clipId).append('rect').attr('x', 0).attr('y', 0).attr('height', h).attr('width', reduz ? w : 0);
    const gl = g.append('g').attr('clip-path', `url(#${clipId})`);
    const gerar = d3.line().curve(d3.curveMonotoneX).x((v, k) => x(P.serieMeses[k])).y((v) => y(v));
    // a de destaque por último, para ficar por cima
    [...series].sort((a, b) => a.destaque - b.destaque).forEach((s) => {
      gl.append('path').attr('d', gerar(s.valores)).attr('fill', 'none')
        .attr('stroke', s.destaque ? OURO_ESCURO : TEAL).attr('stroke-width', s.destaque ? 3 : 2).attr('stroke-linejoin', 'round');
    });

    // rótulos na ponta: ordenados pela altura e afastados para não se encostarem
    const rot = g.append('g').attr('opacity', reduz ? 1 : 0);
    const passo = 17;
    const pontas = series.map((s) => ({ s, y0: y(s.valores[s.valores.length - 1]) })).sort((a, b) => a.y0 - b.y0);
    pontas.forEach((p, k) => { p.y = k ? Math.max(p.y0, pontas[k - 1].y + passo) : p.y0; });
    for (let k = pontas.length - 1; k >= 0; k--) {
      const limite = k === pontas.length - 1 ? h - m.b : pontas[k + 1].y - passo;
      pontas[k].y = Math.min(pontas[k].y, limite);
    }
    const pct = (v) => `${Math.round(v)}%`;
    pontas.forEach(({ s, y0, y: yr }) => {
      const xe = w - m.r;
      rot.append('circle').attr('cx', xe).attr('cy', y0).attr('r', 3.5).attr('fill', s.destaque ? OURO_ESCURO : TEAL);
      if (Math.abs(yr - y0) > 3) rot.append('line').attr('x1', xe + 4).attr('x2', xe + 10).attr('y1', y0).attr('y2', yr).attr('stroke', TINTA_SUAVE).attr('stroke-opacity', 0.5);
      const t = rot.append('text').attr('x', xe + 12).attr('y', yr + 4).attr('fill', TINTA).attr('font-size', fonte);
      t.append('tspan').attr('font-weight', 700).attr('fill', s.destaque ? OURO_ESCURO : TINTA).text(`${pct(s.valores[s.valores.length - 1])} `);
      t.append('tspan').attr('font-weight', s.destaque ? 700 : 500).text(s.nome);
      rot.append('text').attr('x', m.l + 6).attr('y', y(s.valores[0]) - 6).attr('fill', TINTA_SUAVE).attr('font-size', 11.5)
        .attr('font-weight', s.destaque ? 700 : 500).text(s.destaque ? `${pct(s.valores[0])} em ${P.rotuloMesCurto(P.ini)}` : '');
    });
    return {
      mostrar() {
        if (reduz) return;
        clip.interrupt().attr('width', 0).transition().duration(2400).ease(d3.easeCubicInOut).attr('width', w);
        rot.interrupt().attr('opacity', 0).transition().delay(1900).duration(700).attr('opacity', 1);
      },
    };
  }

  window.GRAFICOS = { crescimento, fatias, linhas };
})();
