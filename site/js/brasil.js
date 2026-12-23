/* Página do Brasil: preenche os textos a partir dos dados, troca a cena do palco conforme a rolagem
   (mapa 3D dos estados, gráficos e mapa plano das cidades), busca de cidade e tabela dos estados.
   Os títulos seguem regras parecidas com as dos estados (docs/01-narrativa.md). */
(function () {
  const U = window.UTIL, B = window.BR, P = window.PIX;
  const { ref, ini, ref12 } = B;
  const { esc, fmtInt, fmtDec, sinal, mil, brl, porExtenso, listaE, corAdocao, RAMPA, semAcento } = U;
  const M = U.maiuscula;
  const OURO = '#E8A33D', TEAL = '#0E8A7D', CHAO_SE = '#BEDBD3';
  const ALTURA = 32, ALTURA_EMP = 17;
  const $ = (s) => document.querySelector(s);
  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const estreito = window.matchMedia('(max-width: 899px)').matches;
  const pct0 = (v) => fmtInt(v);
  const b = (x) => `<b>${x}</b>`;

  // ------------------------------------------------------------------ números
  const total = B.recTotal(ref), total0 = B.recTotal(ini);
  const ordUf = [...B.ufs].sort((a, c) => c.rec[ref] - a.rec[ref]);
  const topUf = ordUf[0];
  const shareUf = (u) => (100 * u.rec[ref]) / total;
  const popUf = (u) => (100 * u.pop) / B.popTotal;
  const regs = B.regioes.map((r) => ({
    ...r,
    s0: (100 * B.recRegiao(r.k, ini)) / total0,
    s: (100 * B.recRegiao(r.k, ref)) / total,
    serie: B.serieMeses.map((i) => (100 * B.recRegiao(r.k, i)) / B.recTotal(i)),
    pop: (100 * B.popRegiao(r.k)) / B.popTotal,
    ad: B.adocaoRegiao(r.k, ref),
  }));
  const regTop = [...regs].sort((a, c) => c.s - a.s)[0];
  const regMudou = [...regs].sort((a, c) => Math.abs(c.s - c.s0) - Math.abs(a.s - a.s0))[0];
  const concentrado = regTop.s >= 1.3 * regTop.pop;
  const nComPop = B.comPop.length;
  const c50 = B.acima50(ref), c50_12 = B.acima50(ref12);
  const fracHabito = c50 / nComPop;
  const ad0 = B.adocaoBr(ini), ad12 = B.adocaoBr(ref12), adR = B.adocaoBr(ref);
  const anos = Math.round((ref - ini + 1) / 12);
  const topCid = B.cidadesPorValor[0];
  const top10 = (100 * B.cidadesPorValor.slice(0, 10).reduce((a, c) => a + c.rec, 0)) / total;
  const ordAd = [...B.ufs].sort((a, c) => B.adocaoUf(c, ref) - B.adocaoUf(a, ref));
  const adTop = ordAd[0], adBaixo = ordAd[ordAd.length - 1];
  // o estado do topo é puxado por alguma cidade com mais gente fazendo Pix do que moradores?
  const puxa = B.comPop.filter((c) => c.uf === adTop.sigla && B.adocaoCidade(c) > 100).sort((a, c) => B.adocaoCidade(c) - B.adocaoCidade(a))[0];
  const regAd = [...regs].sort((a, c) => c.ad - a.ad);
  const empNovas = B.empresas(ref) - B.empresas(ref12);
  const gBr = 100 * (B.empresas(ref) / B.empresas(ref12) - 1);
  const ordEmp = [...B.ufs].sort((a, c) => B.crescEmpUf(c) - B.crescEmpUf(a));
  const parcial = (B.raw.meses_parciais || []).filter((m) => m !== B.meses[0]).pop();
  const nd = B.raw.nao_informado.rec[ref] || 0;

  // ------------------------------------------------------------------ textos
  const V = {
    mesRef: B.rotuloMes(ref), mesIni: B.rotuloMes(ini), totalRec: brl(total),
    pessoas: mil(B.somaUf('pf', ref)), empresas: mil(B.empresas(ref)),
    pessoasDd: B.somaUf('pf', ref) >= 1e6 ? 'de pessoas fizeram Pix' : 'pessoas fizeram Pix',
    empresasDd: B.empresas(ref) >= 1e6 ? 'de empresas receberam Pix' : 'empresas receberam Pix',
    nCidades: fmtInt(nComPop),
    popAno: B.raw.fonte.match(/\(([^)]*)\)\s*$/)[1].replace('estimativa ', 'estimativa de '),
    mesParcial: parcial ? U.nomeMesLongo(parcial) : 'o mês corrente',
    geradoEm: B.raw.gerado_em.slice(0, 10).split('-').reverse().join('/'),
    semMunicipio: brl(nd),
  };
  const H = {};
  const tese = concentrado
    ? (fracHabito >= 0.9 ? `O dinheiro se concentra no ${regTop.nome}; o hábito, não.` : `O dinheiro se concentra no ${regTop.nome}, e o hábito ainda não chegou a todo canto.`)
    : (fracHabito >= 0.9 ? 'O dinheiro e o hábito se espalham pelo país.' : 'O hábito ainda não chegou a todo canto.');
  H.lede = `${M(porExtenso(anos))} anos de Pix, ${B.ufs.length} estados, ${fmtInt(nComPop)} cidades. ${tese}`;
  H.tAbertura = `Em ${V.mesRef}, o Brasil recebeu ${b(V.totalRec)} por Pix`;

  // Parte 1: concentração (estado e região que mais recebem)
  H.tConc = `${esc(topUf.nome)} tem ${pct0(popUf(topUf))}% dos moradores do país e recebe ${b(pct0(shareUf(topUf)))}% de todo o Pix`;
  H.pConc = `Só ${esc(topCid.nome)} (${topCid.uf}) recebe ${pct0((100 * topCid.rec) / total)}% do Pix do Brasil. As 10 cidades que mais recebem somam ${pct0(top10)}%.`;
  // barras: de cada R$ 100, quanto fica em cada região (o mesmo arredondamento do texto e do gráfico)
  const reais = regs.map((r) => Math.round(r.s));
  H.barras = `<figcaption>De cada R$ 100 recebidos por Pix no Brasil</figcaption><ul>` +
    regs.map((r, k) => ({ r, v: reais[k] })).sort((a, c) => c.v - a.v).map(({ r, v }) =>
      `<li${r === regTop ? ' class="dest"' : ''}><span class="b-nome">${r.nome}</span><span class="b-barra"><i style="width:${v}%"></i></span><span class="b-valor">R$ ${v}</span><small>${pct0(r.pop)}% dos moradores</small></li>`).join('') + '</ul>';

  // Parte 2: crescimento e fatias por região
  H.tCresc = `Em ${porExtenso(anos)} anos, o Pix cresceu ${b(fmtInt(total / total0))} vezes: de ${brl(total0)} para ${V.totalRec} por mês`;
  const dM = regMudou.s - regMudou.s0;
  H.tFatias = `A fatia do ${regMudou.nome} ${dM <= -2 ? 'encolheu' : dM >= 2 ? 'cresceu' : 'quase não mudou'}: de ${pct0(regMudou.s0)}% para ${pct0(regMudou.s)}%`;
  H.pFatias = `${M(listaE(regs.filter((r) => r !== regMudou).map((r) => (pct0(r.s0) === pct0(r.s) ? `o ${r.nome} ficou em ${pct0(r.s)}%` : `o ${r.nome} foi de ${pct0(r.s0)}% para ${pct0(r.s)}%`))))}.` +
    ` O ${regMudou.nome} tem ${pct0(regMudou.pop)}% dos moradores do país.`;

  // Parte 3: hábito
  H.tH20 = ad0 < 20 ? `Em ${V.mesIni}, o Pix mal tinha chegado: ${b(pct0(ad0))} a cada 100 brasileiros` : `Em ${V.mesIni}, ${b(pct0(ad0))} a cada 100 brasileiros já faziam Pix`;
  H.tH25 = `Em ${B.rotuloMes(ref12)}, ${b(fmtInt(c50_12))} cidades já passavam de 50 a cada 100 moradores`;
  H.pH25 = `Era ${pct0(ad12)} a cada 100 no país inteiro.`;
  H.tH26 = fracHabito >= 0.9
    ? `Hoje, em ${b(fmtInt(c50))} das ${fmtInt(nComPop)} cidades, mais da metade dos moradores faz Pix todo mês`
    : `Hoje, ${b(fmtInt(c50))} das ${fmtInt(nComPop)} cidades já passam da metade dos moradores fazendo Pix todo mês`;
  const difReg = regAd[0].ad - regAd[regAd.length - 1].ad;
  H.pH26 = `Por região, vai de ${pct0(regAd[regAd.length - 1].ad)} a cada 100 moradores no ${regAd[regAd.length - 1].nome} a ${pct0(regAd[0].ad)} no ${regAd[0].nome}` +
    (difReg < 15 ? ': uma diferença pequena perto da do dinheiro.' : '.') +
    ` Entre os estados, ${esc(B.nomes(adTop).o)} lidera (${pct0(B.adocaoUf(adTop, ref))})` +
    (puxa ? `, puxado por ${esc(puxa.nome)}, com mais gente fazendo Pix com cadastro na cidade do que moradores` : '') +
    `; ${esc(B.nomes(adBaixo).o)} tem o menor valor (${pct0(B.adocaoUf(adBaixo, ref))}). Passe o mouse no mapa para ver cada cidade.`;

  // Parte 4: empresas
  const top3 = ordEmp.slice(0, 3), baixo = ordEmp[ordEmp.length - 1];
  H.tEmp = `Em um ano, ${b(mil(empNovas))} ${empNovas >= 1e6 ? 'de ' : ''}empresas passaram a receber Pix no Brasil`;
  H.pEmp = `Crescimento em 12 meses: ${b(sinal(gBr))} no país. Cresceu mais ${listaE(top3.map((u) => `${esc(B.nomes(u).no)} (${sinal(B.crescEmpUf(u))})`))}, e menos ${esc(B.nomes(baixo).no)} (${sinal(B.crescEmpUf(baixo))}). Cada coluna é um estado; em dourado, os três que mais cresceram.`;

  document.querySelectorAll('[data-v]').forEach((el) => { const k = el.dataset.v; if (k in V) el.textContent = V[k]; else console.warn('data-v sem valor:', k); });
  document.querySelectorAll('[data-h]').forEach((el) => { const k = el.dataset.h; if (k in H) el.innerHTML = H[k]; else console.warn('data-h sem valor:', k); });

  // cartões de resumo: com número longo (ex.: "148,6 milhões"), letra menor no celular
  document.querySelectorAll('.stats').forEach((el) => el.classList.toggle('compacto', [...el.querySelectorAll('dt')].some((dt) => dt.textContent.length > 10)));

  // ------------------------------------------------------------------ cenas
  const memo = {};
  const lazy = (k, f) => (memo[k] ||= f());
  const colsValor = (destaque) => lazy('cv' + destaque, () => {
    const max = topUf.rec[ref];
    return new Map(B.ufs.map((u) => [u.sigla, { h: (ALTURA * u.rec[ref]) / max, cor: destaque && u === topUf ? OURO : TEAL, larg: 1.5 }]));
  });
  const colsEmp = () => lazy('ce', () => {
    const max = B.crescEmpUf(ordEmp[0]);
    const ouro = new Set(top3.map((u) => u.sigla));
    return new Map(B.ufs.map((u) => [u.sigla, { h: (ALTURA_EMP * Math.max(B.crescEmpUf(u), 0)) / max, cor: ouro.has(u.sigla) ? OURO : TEAL, larg: 1.5 }]));
  });
  const chaoRegiao = () => lazy('cr', () => new Map(B.ufs.filter((u) => u.regiao === regTop.k).map((u) => [u.sigla, CHAO_SE])));
  const chaoAdocaoUf = () => lazy('cau', () => new Map(B.ufs.map((u) => [u.sigla, corAdocao(B.adocaoUf(u, ref))])));
  const coresCidades = (m) => lazy('cc' + m, () => new Map(B.cidades.map((c) => [c.id, c.pop ? corAdocao(B.adocaoCidade(c, m)) : '#DCE9E5'])));

  const cenas = {
    hero: { cam: { polar: 1.0, zoom: 1.12, dx: -4 }, deriva: true, chao: new Map() },
    abertura: { cam: { polar: 1.0, zoom: 1.12, y: 8, dx: -4 }, deriva: true, chao: new Map(), cols: () => colsValor(false), legenda: 'valor', tipo: 'valor', rotulos: () => [{ id: topUf.sigla, texto: topUf.nome }] },
    concentracao: { cam: { foco: topUf.sigla, zoom: 1.2, polar: 1.05, azim: 0.3, y: 10, dx: -6, dz: 6 }, chao: chaoRegiao, cols: () => colsValor(true), legenda: 'valor', tipo: 'valor', rotulos: () => [{ id: topUf.sigla, texto: topUf.nome }] },
    cresc: { cam: { polar: 0.5, zoom: 0.9 }, chao: new Map(), grafico: 'cresc' },
    fatias: { cam: { polar: 0.5, zoom: 0.9 }, chao: new Map(), grafico: 'fatias' },
    hab20: { cidades: 'ini', mes: ini, legenda: 'adocao', tipo: 'cidade' },
    hab25: { cidades: 'ref12', mes: ref12, legenda: 'adocao', tipo: 'cidade' },
    hab26: { cidades: 'ref', mes: ref, legenda: 'adocao', tipo: 'cidade' },
    emp: { cam: { polar: 1.0, zoom: 1.12, azim: 0.2, y: 5, dx: -4 }, chao: new Map(), cols: colsEmp, legenda: 'emp', tipo: 'emp', rotulos: () => top3.map((u) => ({ id: u.sigla, texto: u.nome })) },
    ranking: null, // depende do critério escolhido (ver o ranking, abaixo)
    busca: { cam: { polar: 0.15, zoom: 0.9, dx: -14, dz: -4 }, chao: chaoAdocaoUf, legenda: 'adocao', tipo: 'uf', busca: true },
  };

  // ------------------------------------------------------------------ ranking dos estados
  const recMorador = (u) => u.rec[ref] / u.pop;
  // uma casa decimal, para não mostrar empates que não existem
  const milMorador = (v) => `R$ ${fmtDec(v / 1e3, 1)} mil`;
  const sinal1 = (v) => `${v >= 0 ? '+' : '−'}${fmtDec(Math.abs(v), 1)}%`;
  const aCada100 = (v) => `${pct0(v)} a cada 100`;
  const criterios = {
    uso: {
      valor: (u) => B.adocaoUf(u, ref), fmt: (v) => fmtDec(v, 1), medida: `Pessoas que fizeram Pix a cada 100 moradores, em ${V.mesRef}`,
      titulo: (u, v) => `${esc(M(B.nomes(u).o))} é onde mais gente faz Pix: ${b(aCada100(v))} moradores`,
      nota: () => `No país, são ${aCada100(adR)}.` + (puxa ? ` ${esc(M(B.nomes(adTop).o))} é puxado por ${esc(puxa.nome)}, com mais gente fazendo Pix com cadastro na cidade do que moradores.` : ''),
      cena: { cam: { polar: 0.15, zoom: 0.9, dx: -14, dz: -4 }, chao: chaoAdocaoUf, legenda: 'adocao', tipo: 'uso' },
    },
    valor: {
      valor: (u) => u.rec[ref], fmt: brl, medida: `Valor recebido por Pix em ${V.mesRef}`,
      titulo: (u, v) => `${esc(M(B.nomes(u).o))} é quem mais recebe: ${b(brl(v))} no mês`,
      nota: () => `É ${pct0(shareUf(topUf))}% dos ${brl(total)} do país. Estados com mais moradores tendem a ficar no alto; para comparar tamanhos diferentes, veja "Por morador".`,
      cena: { cols: () => colsRanking('valor', ALTURA), legenda: 'valor', tipo: 'valor' },
    },
    morador: {
      valor: recMorador, fmt: milMorador, medida: `Valor recebido por Pix dividido pelos moradores, em ${V.mesRef}`,
      titulo: (u, v) => `${esc(M(B.nomes(u).o))} recebe mais por morador: ${b(milMorador(v))} no mês`,
      nota: () => `No país, são ${milMorador(total / B.popTotal)}. Não é renda: inclui empresas e transferências, contadas na cidade do cadastro no banco.`,
      cena: { cols: () => colsRanking('morador', 24), legenda: 'morador', tipo: 'morador' },
    },
    empresas: {
      valor: B.crescEmpUf, fmt: sinal1, medida: `Crescimento do número de empresas recebendo Pix, de ${B.rotuloMes(ref12)} a ${V.mesRef}`,
      titulo: (u, v) => `${esc(M(B.nomes(u).o))} é onde o número de empresas com Pix mais cresceu: ${b(sinal(v))} em um ano`,
      nota: () => `No país, o crescimento foi de ${sinal(gBr)}.`,
      cena: { cols: () => colsRanking('empresas', ALTURA_EMP), legenda: 'emp', tipo: 'emp' },
    },
  };
  const ordenar = (k) => lazy('rk' + k, () => [...B.ufs].sort((a, c) => criterios[k].valor(c) - criterios[k].valor(a)));
  const colsRanking = (k, altura) => lazy('cr' + k, () => {
    const ord = ordenar(k), max = criterios[k].valor(ord[0]);
    return new Map(ord.map((u, i) => [u.sigla, { h: (altura * Math.max(criterios[k].valor(u), 0)) / max, cor: i < 3 ? OURO : TEAL, larg: 1.5 }]));
  });
  let rankTudo = false;
  const rankLista = $('#rank'), rankMais = $('#rank-mais'), nPrimeiros = estreito ? 5 : 10;
  const rankLinhas = new Map(B.ufs.map((u) => {
    const li = document.createElement('li');
    li.innerHTML = `<a href="${u.sigla.toLowerCase()}/" title="Abrir a reportagem ${esc(B.nomes(u).do)}"><span class="r-pos"></span><span class="r-nome">${esc(u.nome)}</span><span class="r-barra"><i></i></span><span class="r-valor"></span></a>`;
    return [u.sigla, li];
  }));
  function mostrarRanking(k) {
    const c = criterios[k], ord = ordenar(k), max = c.valor(ord[0]);
    const antes = new Map([...rankLinhas].map(([s, li]) => [s, li.isConnected && !li.hidden ? li.offsetTop : null]));
    ord.forEach((u, i) => {
      const li = rankLinhas.get(u.sigla), v = c.valor(u);
      li.hidden = !rankTudo && i >= nPrimeiros;
      li.classList.toggle('podio', i < 3);
      li.querySelector('.r-pos').textContent = `${i + 1}º`;
      li.querySelector('.r-valor').textContent = c.fmt(v);
      li.querySelector('i').style.width = `${(100 * Math.max(v, 0)) / max}%`;
      rankLista.appendChild(li);
    });
    // as linhas deslizam da posição antiga para a nova
    if (!reduz) rankLinhas.forEach((li, s) => {
      const y = antes.get(s);
      if (li.hidden || y === null || y === li.offsetTop) return;
      li.animate([{ transform: `translateY(${y - li.offsetTop}px)` }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2,.7,.2,1)' });
    });
    $('#t-rank').innerHTML = c.titulo(ord[0], max).replace(/R\$ ([\d,]+) /g, 'R$\u00a0$1\u00a0'); // não separa "R$" do número
    $('#rank-medida').textContent = c.medida;
    $('#rank-nota').textContent = '';
    $('#rank-nota').insertAdjacentHTML('beforeend', c.nota());
    document.querySelectorAll('[data-criterio]').forEach((bt) => bt.setAttribute('aria-pressed', bt.dataset.criterio === k));
    cenas.ranking = { cam: { polar: 1.0, zoom: estreito ? 0.98 : 1.12, azim: 0.2, y: 5, dx: estreito ? 0 : -4 }, chao: new Map(), rotulos: () => ord.slice(0, 3).map((u) => ({ id: u.sigla, texto: u.nome })), ...c.cena };
  }

  // ------------------------------------------------------------------ palco
  const palco = $('#palco');
  const tip = $('#tip');
  let cenaAtual = null;
  const mapa = window.MAPA.criar($('#mapa'), {
    aoPassar(id, ev) { if (!id || !cenaAtual) { tip.classList.remove('on'); return; } dica(textoUf(B.porSigla.get(id)), ev); },
    aoClicar(id) { if (id && cenas[cenaAtual] && cenas[cenaAtual].busca) location.href = `${id.toLowerCase()}/`; },
  });

  function textoUf(u) {
    const c = cenas[cenaAtual];
    if (!u || !c || !c.tipo) return null;
    const nome = `<b>${esc(u.nome)}</b>`;
    switch (c.tipo) {
      case 'valor': return `${nome}<br>${brl(u.rec[ref])} recebidos (${fmtDec(shareUf(u), 1)}% do país)<br><span>${pct0(popUf(u))}% dos moradores</span>`;
      case 'emp': return `${nome}<br>${sinal(B.crescEmpUf(u))} em 12 meses<br>${fmtInt(u.pj[ref12])} → ${fmtInt(u.pj[ref])} empresas`;
      case 'uso': return `${nome}<br>${pct0(B.adocaoUf(u, ref))} a cada 100 moradores fizeram Pix`;
      case 'morador': return `${nome}<br>${milMorador(recMorador(u))} por morador<br><span>${brl(u.rec[ref])} para ${U.popTxt(u.pop)} moradores</span>`;
      case 'uf': return `${nome}<br>${pct0(B.adocaoUf(u, ref))} a cada 100 moradores fizeram Pix<br><span>Clique para abrir o estado</span>`;
      default: return nome;
    }
  }
  function textoCidade(id) {
    const c = B.cidadePorId.get(id), cn = cenas[cenaAtual];
    if (!c || !cn || !cn.cidades) return null;
    if (!c.pop) return `<b>${esc(c.nome)}</b> (${c.uf})<br>sem população do IBGE`;
    return `<b>${esc(c.nome)}</b> (${c.uf})<br>${pct0(B.adocaoCidade(c, cn.cidades))} a cada 100 moradores fizeram Pix<br><span>${B.rotuloMes(cn.mes)}</span>`;
  }
  let tempoDica;
  function dica(html, ev) {
    if (!html) { tip.classList.remove('on'); return; }
    tip.innerHTML = html;
    const r = palco.getBoundingClientRect();
    const x = Math.min(Math.max(ev.clientX - r.left, 90), r.width - 90);
    const y = Math.max(ev.clientY - r.top - 12, 60);
    tip.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    tip.classList.add('on');
    clearTimeout(tempoDica);
    if (ev.pointerType && ev.pointerType !== 'mouse') tempoDica = setTimeout(() => tip.classList.remove('on'), 3500);
  }

  // mapa das cidades: 2,7 MB de malha, carregada depois que a página abre
  let mapaCidades = null, coresPendentes = null, carregando = false;
  function carregarCidades() {
    if (carregando) return;
    carregando = true;
    const s = document.createElement('script');
    s.src = 'dados/geo/br-municipios.js';
    s.onload = () => {
      mapaCidades = window.MAPA_CIDADES.criar($('#mapa-cidades'), {
        geoCidades: window.GEO_BR_MUNICIPIOS, geoEstados: window.GEO_ESTADOS,
        aoPassar: (id, ev) => dica(id && textoCidade(id), ev),
      });
      palco.classList.add('cidades-prontas');
      if (coresPendentes) mapaCidades.pintar(coresPendentes);
    };
    document.body.appendChild(s);
  }
  if (document.readyState === 'complete') setTimeout(carregarCidades, 400);
  else addEventListener('load', () => setTimeout(carregarCidades, 400));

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
    const caps = { morador: `${alt} = valor recebido por Pix por morador em ${B.rotuloMes(ref)}`, valor: `${alt} = valor recebido por Pix em ${B.rotuloMes(ref)}`, emp: `${alt} = crescimento do número de empresas recebendo Pix em 12 meses` };
    legendaCap.textContent = caps[tipo] || '';
    legendaCap.classList.toggle('on', !!caps[tipo]);
  }
  let nAnterior = 0, animN;
  function contar(para) {
    cancelAnimationFrame(animN);
    const de = nAnterior;
    nAnterior = para;
    if (reduz) { contadorN.textContent = fmtInt(para); return; }
    const t0 = performance.now();
    (function passo(t) {
      const k = Math.min((t - t0) / 1200, 1), e = 1 - Math.pow(1 - k, 3);
      contadorN.textContent = fmtInt(de + (para - de) * e);
      if (k < 1) animN = requestAnimationFrame(passo);
    })(t0);
  }
  const c50De = (m) => B.comPop.filter((c) => B.adocaoCidade(c, m) > 50).length;

  let graficos = {};
  function construirGraficos() {
    graficos = {
      cresc: window.GRAFICOS.crescimento($('#chart-cresc')),
      fatias: window.GRAFICOS.linhas($('#chart-fatias'), {
        titulo: 'Quanto do Pix do Brasil fica em cada região, mês a mês',
        descricao: regs.map((r) => `${r.nome}: de ${pct0(r.s0)}% para ${pct0(r.s)}%`).join('; ') + '.',
        series: regs.map((r) => ({ nome: r.nome, valores: r.serie, destaque: r === regMudou })),
      }),
    };
  }

  function definirCena(nome) {
    if (nome === cenaAtual || !cenas[nome]) return;
    cenaAtual = nome;
    const c = cenas[nome];
    palco.dataset.cena = nome;
    tip.classList.remove('on');
    if (c.cam) {
      const cam = { ...c.cam };
      if (estreito && (c.busca || c.tipo === 'uso')) Object.assign(cam, { zoom: 0.8, dx: 0, dz: -4 });
      const r = window.MAPA.proporcao;
      if (cam.polar >= 0.5 && r > 0.9) { const f = Math.max(0.8, 1 - (r - 0.9) * 0.35); cam.zoom = (cam.zoom || 1) * f; cam.dx = (cam.dx || 0) * f; }
      const chao = new Map(typeof c.chao === 'function' ? c.chao() : c.chao);
      mapa.definirCena({ chao, cols: c.cols ? new Map(c.cols()) : null, cam, deriva: c.deriva, rotulos: c.rotulos ? c.rotulos() : [] });
    }
    if (c.cidades) {
      const cores = coresCidades(c.cidades);
      if (mapaCidades) mapaCidades.pintar(cores); else { coresPendentes = cores; carregarCidades(); }
    }
    montarLegenda(c.legenda);
    contador.classList.toggle('on', !!c.cidades);
    if (c.cidades) {
      contar(c50De(c.cidades));
      contadorTxt.textContent = `têm mais de 50 pessoas fazendo Pix a cada 100 moradores (${B.rotuloMesCurto(c.mes)})`;
    } else nAnterior = 0;
    if (c.grafico && graficos[c.grafico]) graficos[c.grafico].mostrar();
  }

  // ------------------------------------------------------------------ rolagem
  const passos = [...document.querySelectorAll('.step')];
  const obs = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { passos.forEach((p) => p.classList.remove('ativo')); e.target.classList.add('ativo'); definirCena(e.target.dataset.scene); } });
  }, { rootMargin: '-42% 0px -42% 0px' });
  passos.forEach((p) => obs.observe(p));
  new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('visivel', e.isIntersecting)), { threshold: 0.35 }).observe($('.barras'));
  new IntersectionObserver((es) => mapa.pausar && mapa.pausar(!es[0].isIntersecting), { rootMargin: '200px' }).observe($('#story'));
  const barra = $('#barra');
  addEventListener('scroll', () => {
    const t = document.documentElement;
    barra.style.transform = `scaleX(${Math.min(1, t.scrollTop / (t.scrollHeight - innerHeight))})`;
  }, { passive: true });

  // ------------------------------------------------------------------ busca de cidade (no Brasil todo)
  const input = $('#cidade'), res = $('#resultado'), lista = $('#lista-cidades');
  const rotulo = (c) => `${c.nome} (${c.uf})`;
  const ordenadas = [...B.comPop].sort((a, c) => a.nome.localeCompare(c.nome, 'pt') || a.uf.localeCompare(c.uf));
  lista.innerHTML = ordenadas.map((c) => `<option value="${esc(rotulo(c))}"></option>`).join('');
  const porRotulo = new Map(B.comPop.map((c) => [semAcento(rotulo(c)), c]));
  // só o nome também vale, quando não há outra cidade com o mesmo nome
  const porNome = new Map();
  B.comPop.forEach((c) => { const k = semAcento(c.nome); porNome.set(k, porNome.has(k) ? null : c); });

  function escolher(c) {
    const u = B.porSigla.get(c.uf);
    const a = B.adocaoCidade(c), a0 = B.adocaoCidade(c, 'ini');
    input.value = rotulo(c);
    history.replaceState(null, '', `#cidade=${c.id}`);
    const link = `${c.uf.toLowerCase()}/#c=${c.id}`;
    res.innerHTML = `
      <h3>${esc(c.nome)} <small>${esc(u.nome)}</small></h3>
      <p class="grande"><b>${pct0(a)}</b> a cada 100 moradores fizeram Pix em ${B.rotuloMes(ref)}</p>
      <ul>
        <li>${fmtInt(B.rankAdocao.get(c.id))}ª posição entre as ${fmtInt(nComPop)} cidades do Brasil (a 1ª é a que mais usa). A média ${esc(B.nomes(u).do)} é ${pct0(B.adocaoUf(u, ref))}, e a do país, ${pct0(adR)}.</li>
        <li>Em ${B.rotuloMes(ini)}, eram ${pct0(a0)} a cada 100.</li>
        <li>Recebeu ${brl(c.rec)} por Pix no mês, com ${fmtInt(c.pj)} empresas recebendo.</li>
      </ul>
      ${a > 100 ? '<p class="nota">Mais de 100 a cada 100: há mais gente fazendo Pix com cadastro na cidade do que moradores. Provavelmente são cadastros de quem vive em outro lugar.</p>' : ''}
      <a class="compartilhar" href="${link}">Ver ${esc(c.nome)} na página ${esc(B.nomes(u).do)} →</a>`;
  }
  function aoDigitar() {
    const t = semAcento(input.value.trim());
    const c = porRotulo.get(t) || porNome.get(t);
    if (c) escolher(c);
  }
  input.addEventListener('input', aoDigitar);
  input.addEventListener('change', aoDigitar);
  $('#sorteio').addEventListener('click', () => escolher(B.comPop[Math.floor(Math.random() * B.comPop.length)]));
  const h0 = (location.hash.match(/^#cidade=(\d{7})$/) || [])[1];
  if (h0 && B.cidadePorId.has(h0)) { escolher(B.cidadePorId.get(h0)); setTimeout(() => $('#fim').scrollIntoView({ block: 'center' }), 300); }

  // ------------------------------------------------------------------ tabela dos estados
  (function tabela() {
    const corpo = $('#tabela tbody');
    const linhas = B.ufs.map((u) => ({
      u, nome: u.nome, pop: u.pop, adoc: B.adocaoUf(u, ref), rec: u.rec[ref] / 1e9, pj: u.pj[ref], cresc: B.crescEmpUf(u), c50: (100 * u.c50[ref]) / u.n,
    }));
    let ordem = { k: 'rec', dir: -1 };
    function desenhar() {
      linhas.sort((a, c) => { const va = a[ordem.k], vb = c[ordem.k]; return (typeof va === 'string' ? va.localeCompare(vb, 'pt') : va - vb) * ordem.dir; });
      corpo.innerHTML = linhas.map((l) => `<tr><th scope="row"><a href="${l.u.sigla.toLowerCase()}/">${esc(l.nome)}</a></th><td>${fmtInt(l.pop)}</td><td>${fmtDec(l.adoc, 1)}</td><td>${fmtDec(l.rec, 1)}</td><td>${fmtInt(l.pj)}</td><td>${sinal(l.cresc)}</td><td>${fmtInt(l.c50)}%</td></tr>`).join('');
      document.querySelectorAll('#tabela th').forEach((th) => {
        const bt = th.querySelector('button');
        if (bt) th.setAttribute('aria-sort', bt.dataset.k === ordem.k ? (ordem.dir > 0 ? 'ascending' : 'descending') : 'none');
      });
    }
    document.querySelectorAll('#tabela button').forEach((bt) => bt.addEventListener('click', () => {
      const k = bt.dataset.k;
      ordem = { k, dir: ordem.k === k ? -ordem.dir : (k === 'nome' ? 1 : -1) };
      desenhar();
    }));
    desenhar();
  })();

  // ------------------------------------------------------------------ início
  let criterio = 'uso';
  mostrarRanking(criterio);
  document.querySelectorAll('[data-criterio]').forEach((bt) => bt.addEventListener('click', () => {
    criterio = bt.dataset.criterio;
    mostrarRanking(criterio);
    if (cenaAtual === 'ranking') { cenaAtual = null; definirCena('ranking'); }
  }));
  rankMais.addEventListener('click', () => {
    rankTudo = !rankTudo;
    rankMais.setAttribute('aria-expanded', rankTudo);
    rankMais.textContent = rankTudo ? `Mostrar só os ${nPrimeiros} primeiros` : `Ver os ${B.ufs.length} estados`;
    mostrarRanking(criterio);
    if (!rankTudo) document.querySelector('[data-scene="ranking"]').scrollIntoView({ behavior: 'instant', block: 'start' });
  });
  construirGraficos();
  let adiar;
  addEventListener('resize', () => { clearTimeout(adiar); adiar = setTimeout(() => { construirGraficos(); const c = cenas[cenaAtual]; if (c && c.grafico) graficos[c.grafico].mostrar(); }, 250); });
  definirCena('hero');
  document.documentElement.classList.add('pronto');
})();
